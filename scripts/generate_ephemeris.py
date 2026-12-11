"""Generate the frontend's private, offline position table from NASA/JPL DE440s.

Usage:
    python3 front/scripts/generate_ephemeris.py de440s.bsp front/assets/ephemeris.bin

Kernel: https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp
SPK layout: https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html
DAF layout: https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/daf.html
Frame model: Hilton et al. (2006), doi:10.1007/s10569-006-0001-2.
The P03 angles and rotation convention are documented in ERFA pfw06/ecm06.
Historical time scale: https://eclipse.gsfc.nasa.gov/SEcat5/deltatpoly.html
Leap-second table: https://www.ietf.org/timezones/data/leap-seconds.list

The raw little-endian Float32 table has five columns: Sun mean ecliptic
longitude and latitude of date, Moon mean ecliptic longitude and latitude
of date (all in degrees), and the Moon illuminated fraction [0, 1].
All positions are geometric and geocentric. The table does not apply apparent
light-time, aberration, nutation, an observer's parallax, or atmospheric effects.
"""

import argparse
import hashlib
import struct
from pathlib import Path
from typing import NamedTuple

import numpy as np


START = np.datetime64("1899-12-30T00:00:00", "s")
END = np.datetime64("2101-01-02T00:00:00", "s")
STEP = np.timedelta64(6, "h")
J2000 = np.datetime64("2000-01-01T12:00:00", "s")
DAY = 86400
LEAP_DATES = np.asarray("""
1972-01-01 1972-07-01 1973-01-01 1974-01-01 1975-01-01 1976-01-01
1977-01-01 1978-01-01 1979-01-01 1980-01-01 1981-07-01 1982-07-01
1983-07-01 1985-07-01 1988-01-01 1990-01-01 1991-01-01 1992-07-01
1993-07-01 1994-07-01 1996-01-01 1997-07-01 1999-01-01 2006-01-01
2009-01-01 2012-07-01 2015-07-01 2017-01-01
""".split(), dtype="datetime64[s]")


class Segment(NamedTuple):
    start: float
    stop: float
    first_address: int
    last_address: int


def read_segments(kernel):
    """Read one-based DAF word addresses for J2000, SPK type 2 segments."""
    if kernel[:8] != b"DAF/SPK ":
        raise ValueError("Expected a DAF/SPK kernel")
    endian = {b"LTL-IEEE": "<", b"BIG-IEEE": ">"}.get(kernel[88:96])
    if endian is None:
        raise ValueError("Unsupported DAF floating-point format")
    if struct.unpack_from(endian + "2i", kernel, 8) != (2, 6):
        raise ValueError("Expected SPK summary layout ND=2, NI=6")

    record_number, = struct.unpack_from(endian + "i", kernel, 76)
    segments = {}
    seen = set()
    while record_number:
        if record_number in seen or not 1 <= record_number <= len(kernel) // 1024:
            raise ValueError("Invalid DAF summary record chain")
        seen.add(record_number)
        offset = (record_number - 1) * 1024
        next_record, _, summary_count = struct.unpack_from(endian + "3d", kernel, offset)
        if not 0 <= summary_count <= 25 or summary_count != int(summary_count):
            raise ValueError("Invalid DAF summary count")
        for index in range(int(summary_count)):
            summary = offset + 24 + 40 * index
            start, stop, target, center, frame, kind, first, last = struct.unpack_from(
                endian + "2d6i", kernel, summary
            )
            if frame == 1 and kind == 2:
                if not 1 <= first <= last <= len(kernel) // 8:
                    raise ValueError("Invalid DAF array address")
                segments[(center, target)] = Segment(start, stop, first, last)
        if not 0 <= next_record <= len(kernel) // 1024 or next_record != int(next_record):
            raise ValueError("Invalid next DAF summary record")
        record_number = int(next_record)
    return segments, endian


def spk_positions(kernel, segment, endian, tdb_seconds):
    """Evaluate type 2 vector polynomials at barycentric dynamical times."""
    if np.any(tdb_seconds < segment.start) or np.any(tdb_seconds > segment.stop):
        raise ValueError("Sampling range lies outside an SPK segment")

    word_count = segment.last_address - segment.first_address + 1
    words = np.frombuffer(
        kernel, dtype=endian + "f8", count=word_count, offset=(segment.first_address - 1) * 8
    )
    initial, interval, record_size, record_count = words[-4:]
    size, count = int(record_size), int(record_count)
    if (
        size < 5 or (size - 2) % 3 or interval <= 0 or count < 1
        or size != record_size or count != record_count or size * count != word_count - 4
    ):
        raise ValueError("Invalid SPK type 2 segment directory")

    all_records = words[:-4].reshape(count, size)
    indexes = ((tdb_seconds - initial) // interval).astype(np.intp)
    records = all_records[np.clip(indexes, 0, count - 1)]
    argument = (tdb_seconds - records[:, 0]) / records[:, 1]
    coefficients = records[:, 2:].reshape(len(records), 3, -1).transpose(2, 1, 0)
    return np.polynomial.chebyshev.chebval(argument, coefficients, tensor=False)


def terrestrial_seconds(times):
    """Seconds from J2000 in TT, treating pre-UTC civil dates as UT1."""
    calendar_seconds = (times - J2000).astype(np.float64)
    utc_era = times >= LEAP_DATES[0]
    result = calendar_seconds + np.searchsorted(LEAP_DATES, times, side="right") + 41.184

    historical = times[~utc_era]
    start_year = historical.astype("datetime64[Y]")
    next_year = start_year + np.timedelta64(1, "Y")
    elapsed = (historical - start_year.astype("datetime64[s]")).astype(np.float64)
    length = (next_year.astype("datetime64[s]") - start_year.astype("datetime64[s]")).astype(np.float64)
    year = start_year.astype(float) + 1970 + elapsed / length
    poly = np.polynomial.polynomial.polyval
    delta = np.select(
        [year < 1900, year < 1920, year < 1941, year < 1961],
        [
            poly(year - 1860, [7.62, .5737, -.251754, .01680668, -.0004473624, 1 / 233174]),
            poly(year - 1900, [-2.79, 1.494119, -.0598939, .0061966, -.000197]),
            poly(year - 1920, [21.20, .84493, -.076100, .0020936]),
            poly(year - 1950, [29.07, .407, -1 / 233, 1 / 2547]),
        ],
        default=poly(year - 1975, [45.45, 1.067, -1 / 260, -1 / 718]),
    )
    result[~utc_era] = calendar_seconds[~utc_era] + delta
    return result


def mean_ecliptic_of_date(vector, tt_seconds):
    """Apply IAU 2006 mean obliquity after the P03 bias and precession."""
    century = tt_seconds / (DAY * 36525)
    poly = np.polynomial.polynomial.polyval
    gamma = np.deg2rad(poly(century, [-.052928, 10.556378, .4932044, -.00031238, -.000002788, .0000000260]) / 3600)
    phi = np.deg2rad(poly(century, [84381.412819, -46.811016, .0511268, .00053289, -.000000440, -.0000000176]) / 3600)
    psi = np.deg2rad(poly(century, [-.041775, 5038.481484, 1.5584175, -.00018522, -.000026452, -.0000000148]) / 3600)

    # Rotating back by the mean obliquity cancels the last P03 matrix factor.
    # Net passive frame rotation is Rz(-psi) @ Rx(phi) @ Rz(gamma).
    x, y, z = vector
    x, y = x * np.cos(gamma) + y * np.sin(gamma), y * np.cos(gamma) - x * np.sin(gamma)
    y, z = y * np.cos(phi) + z * np.sin(phi), z * np.cos(phi) - y * np.sin(phi)
    x, y = x * np.cos(psi) - y * np.sin(psi), y * np.cos(psi) + x * np.sin(psi)
    longitude = np.rad2deg(np.arctan2(y, x)) % 360
    latitude = np.rad2deg(np.arctan2(z, np.hypot(x, y)))
    return longitude, latitude


def generate_table(kernel, times):
    segments, endian = read_segments(kernel)
    tt = terrestrial_seconds(times)

    # Approximate TDB–TT periodic terms, which are under two milliseconds.
    anomaly = np.deg2rad(357.53 + 0.9856003 * tt / DAY)
    tdb = tt + .001657 * np.sin(anomaly) + .000022 * np.sin(2 * anomaly)

    def position(center, target):
        if (center, target) not in segments:
            raise ValueError(f"Kernel is missing J2000 type 2 segment {center} -> {target}")
        return spk_positions(kernel, segments[(center, target)], endian, tdb)

    earth_from_emb = position(3, 399)
    sun = position(0, 10) - position(0, 3) - earth_from_emb
    moon = position(3, 301) - earth_from_emb
    moon_to_sun = sun - moon
    moon_to_earth = -moon
    phase_cosine = np.einsum("ik,ik->k", moon_to_sun, moon_to_earth)
    phase_cosine /= np.linalg.norm(moon_to_sun, axis=0) * np.linalg.norm(moon_to_earth, axis=0)
    illuminated = (1 + np.clip(phase_cosine, -1, 1)) / 2

    sun_lon, sun_lat = mean_ecliptic_of_date(sun, tt)
    moon_lon, moon_lat = mean_ecliptic_of_date(moon, tt)
    samples = np.column_stack((sun_lon, sun_lat, moon_lon, moon_lat, illuminated))
    if not np.isfinite(samples).all():
        raise ValueError("Computed non-finite ephemeris values")
    return samples.astype("<f4")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kernel", type=Path, help="Path to the downloaded DE440s SPK")
    parser.add_argument("output", type=Path, help="Raw Float32 table destination")
    args = parser.parse_args()
    kernel = args.kernel.read_bytes()
    times = np.arange(START, END + STEP, STEP, dtype="datetime64[s]")
    table = generate_table(kernel, times)
    args.output.write_bytes(table.tobytes(order="C"))
    print(f"JPL kernel SHA-256: {hashlib.sha256(kernel).hexdigest()}")
    print(f"Wrote {len(table)} samples at {STEP} from {times[0]}Z to {times[-1]}Z")


if __name__ == "__main__":
    main()
