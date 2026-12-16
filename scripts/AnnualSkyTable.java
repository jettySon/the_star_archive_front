import io.github.cosinekitty.astronomy.*;
import java.time.Instant;
import java.util.Locale;

/** Compile with astronomy 2.1.19 and kotlin-stdlib 1.9.25 on the classpath.
 * Redirect stdout into src/annual-sky-table.json. No birth records are used. */
public class AnnualSkyTable {
    static double longitude(Body body, long seconds) {
        var time = Time.fromMillisecondsSince1970(seconds * 1000L);
        return Astronomy.equatorialToEcliptic(Astronomy.geoVector(body, time, Aberration.Corrected)).getElon();
    }
    public static void main(String[] args) {
        Locale.setDefault(Locale.ROOT);
        long start = Instant.parse("1899-12-28T00:00:00Z").getEpochSecond();
        long end = Instant.parse("2028-01-01T00:00:00Z").getEpochSecond();
        int step = 4 * 86400;
        System.out.printf("{\"version\":\"AE-2.1.19/annual-2027-v1\",\"sunStart\":%d,\"sunStep\":%d,\"sun\":[", start, step);
        for (long t=start; t<end+step; t+=step)
            System.out.printf(t==start ? "%.5f" : ",%.5f", longitude(Body.Sun,t));
        start = Instant.parse("2026-12-31T15:00:00Z").getEpochSecond();
        step = 6*3600;
        System.out.printf("],\"start\":%d,\"step\":%d",start,step);
        for (var body : new Body[]{Body.Jupiter,Body.Saturn}) {
            System.out.printf(",\"%s\":[",body==Body.Jupiter?"jupiter":"saturn");
            for (int i=0; i<=365*4; i++)
                System.out.printf(i==0 ? "%.6f" : ",%.6f", longitude(body,start+(long)i*step));
            System.out.print("]");
        }
        System.out.println("}");
    }
}
