// Selected bright stars, with catalog J2000 equatorial positions and visual
// magnitudes (representative for variable stars). HIP numbers identify records
// in the ESA Hipparcos catalog https://cdsarc.cds.unistra.fr/viz-bin/cat/I/239.
// Naming and magnitudes cross-checked against constellation star lists and
// Yale Bright Star Catalog https://heasarc.gsfc.nasa.gov/W3Browse/catalog/bsc5p.html.
// Connected figures below are simplified guides, not IAU boundary polygons.

function rightAscension(hours, minutes, seconds) {
  return hours + minutes / 60 + seconds / 3600;
}

function declination(sign, degrees, minutes, seconds) {
  return sign * (degrees + minutes / 60 + seconds / 3600);
}

const starRows = [
  // id, Korean name, Hipparcos ID, group, RA (h m s), declination (sign ° ′ ″), V
  ['dubhe', '두베', 54061, 'ursa-major', [11, 3, 43.84], [1, 61, 45, 4.0], 1.79],
  ['merak', '메라크', 53910, 'ursa-major', [11, 1, 50.39], [1, 56, 22, 56.4], 2.37],
  ['phecda', '페크다', 58001, 'ursa-major', [11, 53, 49.74], [1, 53, 41, 41.0], 2.44],
  ['megrez', '메그레즈', 59774, 'ursa-major', [12, 15, 25.45], [1, 57, 1, 57.4], 3.31],
  ['alioth', '알리오트', 62956, 'ursa-major', [12, 54, 1.63], [1, 55, 57, 35.4], 1.77],
  ['mizar', '미자르', 65378, 'ursa-major', [13, 23, 55.54], [1, 54, 55, 31.3], 2.23],
  ['alkaid', '알카이드', 67301, 'ursa-major', [13, 47, 32.55], [1, 49, 18, 47.9], 1.86],

  ['polaris', '북극성', 11767, 'ursa-minor', [2, 31, 47.08], [1, 89, 15, 50.9], 1.97],
  ['yildun', '일둔', 85822, 'ursa-minor', [17, 32, 12.90], [1, 86, 35, 10.8], 4.35],
  ['epsilon-umi', '작은곰자리 엡실론', 82080, 'ursa-minor', [16, 45, 58.16], [1, 82, 2, 14.1], 4.21],
  ['zeta-umi', '작은곰자리 제타', 77055, 'ursa-minor', [15, 44, 3.46], [1, 77, 47, 40.2], 4.29],
  ['eta-umi', '작은곰자리 에타', 79822, 'ursa-minor', [16, 17, 30.50], [1, 75, 45, 16.9], 4.95],
  ['kochab', '코카브', 72607, 'ursa-minor', [14, 50, 42.40], [1, 74, 9, 19.7], 2.07],
  ['pherkad', '페르카드', 75097, 'ursa-minor', [15, 20, 43.75], [1, 71, 50, 2.3], 3.04],

  ['caph', '카프', 746, 'cassiopeia', [0, 9, 10.09], [1, 59, 9, 0.8], 2.28],
  ['schedar', '셰다르', 3179, 'cassiopeia', [0, 40, 30.39], [1, 56, 32, 14.7], 2.24],
  ['gamma-cas', '카시오페이아자리 감마', 4427, 'cassiopeia', [0, 56, 42.50], [1, 60, 43, .3], 2.47],
  ['ruchbah', '루크바', 6686, 'cassiopeia', [1, 25, 48.60], [1, 60, 14, 7.5], 2.68],
  ['segin', '세긴', 8886, 'cassiopeia', [1, 54, 23.68], [1, 63, 40, 12.5], 3.35],

  ['betelgeuse', '베텔게우스', 27989, 'orion', [5, 55, 10.29], [1, 7, 24, 25.3], .42],
  ['bellatrix', '벨라트릭스', 25336, 'orion', [5, 25, 7.87], [1, 6, 20, 59.0], 1.64],
  ['meissa', '메이사', 26207, 'orion', [5, 35, 8.28], [1, 9, 56, 3.0], 3.47],
  ['mintaka', '민타카', 25930, 'orion', [5, 32, .40], [-1, 0, 17, 56.7], 2.20],
  ['alnilam', '알닐람', 26311, 'orion', [5, 36, 12.81], [-1, 1, 12, 6.9], 1.69],
  ['alnitak', '알니타크', 26727, 'orion', [5, 40, 45.52], [-1, 1, 56, 33.3], 1.88],
  ['rigel', '리겔', 24436, 'orion', [5, 14, 32.27], [-1, 8, 12, 5.9], .18],
  ['saiph', '사이프', 27366, 'orion', [5, 47, 45.39], [-1, 9, 40, 10.6], 2.07],

  ['sirius', '시리우스', 32349, 'canis-major', [6, 45, 9.25], [-1, 16, 42, 47.3], -1.46],
  ['mirzam', '미르잠', 30324, 'canis-major', [6, 22, 41.99], [-1, 17, 57, 21.3], 1.98],
  ['wezen', '웨젠', 34444, 'canis-major', [7, 8, 23.49], [-1, 26, 23, 35.5], 1.83],
  ['adhara', '아다라', 33579, 'canis-major', [6, 58, 37.55], [-1, 28, 58, 19.5], 1.50],
  ['aludra', '알루드라', 35904, 'canis-major', [7, 24, 5.71], [-1, 29, 18, 11.2], 2.45],
  ['furud', '푸루드', 30122, 'canis-major', [6, 20, 18.79], [-1, 30, 3, 48.2], 3.02],

  ['deneb', '데네브', 102098, 'cygnus', [20, 41, 25.91], [1, 45, 16, 49.2], 1.25],
  ['sadr', '사드르', 100453, 'cygnus', [20, 22, 13.70], [1, 40, 15, 24.1], 2.23],
  ['gienah-cyg', '알자나', 102488, 'cygnus', [20, 46, 12.43], [1, 33, 58, 10.0], 2.48],
  ['fawaris', '파와리스', 97165, 'cygnus', [19, 44, 58.44], [1, 45, 7, 50.5], 2.86],
  ['albireo', '알비레오', 95947, 'cygnus', [19, 30, 43.29], [1, 27, 57, 34.9], 3.05],

  ['castor', '카스토르', 36850, 'gemini', [7, 34, 36.00], [1, 31, 53, 19.1], 1.90],
  ['pollux', '폴룩스', 37826, 'gemini', [7, 45, 19.36], [1, 28, 1, 34.7], 1.16],
  ['mebsuta', '멥수타', 32246, 'gemini', [6, 43, 55.93], [1, 25, 7, 52.2], 3.06],
  ['tejat', '테자트', 30343, 'gemini', [6, 22, 57.59], [1, 22, 30, 49.9], 2.87],
  ['wasat', '와사트', 35550, 'gemini', [7, 20, 7.39], [1, 21, 58, 56.4], 3.50],
  ['alhena', '알헤나', 31681, 'gemini', [6, 37, 42.70], [1, 16, 23, 57.9], 1.93],

  ['vega', '베가', 91262, 'lyra', [18, 36, 56.19], [1, 38, 46, 58.8], .03],
  ['sheliak', '셸리아크', 92420, 'lyra', [18, 50, 4.79], [1, 33, 21, 45.6], 3.52],
  ['sulafat', '술라파트', 93194, 'lyra', [18, 58, 56.62], [1, 32, 41, 22.4], 3.25],
  ['delta-lyr', '거문고자리 델타²', 92791, 'lyra', [18, 54, 30.29], [1, 36, 53, 55.0], 4.22],
  ['zeta-lyr', '거문고자리 제타¹', 91971, 'lyra', [18, 44, 46.34], [1, 37, 36, 18.2], 4.34],

  ['aldebaran', '알데바란', 21421, 'taurus', [4, 35, 55.24], [1, 16, 30, 33.5], .86],
  ['elnath', '엘나트', 25428, 'taurus', [5, 26, 17.50], [1, 28, 36, 28.3], 1.65],
  ['tianguan', '톈관', 26451, 'taurus', [5, 37, 38.68], [1, 21, 8, 33.3], 2.97],
  ['ain', '아인', 20889, 'taurus', [4, 28, 36.93], [1, 19, 10, 49.9], 3.53],
  ['hyadum-i', '히아둠 I', 20205, 'taurus', [4, 19, 47.53], [1, 15, 37, 39.7], 3.65],
  ['hyadum-ii', '히아둠 II', 20455, 'taurus', [4, 22, 56.03], [1, 17, 32, 33.3], 3.77],
  ['theta-tau', '황소자리 세타²', 20894, 'taurus', [4, 28, 39.67], [1, 15, 52, 15.4], 3.40],
  ['alcyone', '알키오네', 17702, 'taurus', [3, 47, 29.06], [1, 24, 6, 18.9], 2.85],
];

export const brightStars = starRows.map(([id, name, hip, group, ra, dec, magnitude]) => ({
  id, name, hip, group, magnitude,
  raHours: rightAscension(...ra),
  decDegrees: declination(...dec),
}));

const constellationFigures = [
  ['ursa-major', '큰곰자리', 'Ursa Major', [
    ['dubhe', 'merak', 'phecda', 'megrez', 'dubhe'],
    ['megrez', 'alioth', 'mizar', 'alkaid'],
  ]],
  ['ursa-minor', '작은곰자리', 'Ursa Minor', [
    ['polaris', 'yildun', 'epsilon-umi', 'zeta-umi', 'kochab', 'pherkad', 'eta-umi', 'zeta-umi'],
  ]],
  ['cassiopeia', '카시오페이아자리', 'Cassiopeia', [
    ['caph', 'schedar', 'gamma-cas', 'ruchbah', 'segin'],
  ]],
  ['orion', '오리온자리', 'Orion', [
    ['betelgeuse', 'meissa', 'bellatrix', 'mintaka', 'alnilam', 'alnitak', 'betelgeuse'],
    ['mintaka', 'rigel', 'saiph', 'alnitak'],
  ]],
  ['canis-major', '큰개자리', 'Canis Major', [
    ['mirzam', 'sirius', 'wezen', 'aludra'],
    ['wezen', 'adhara', 'furud', 'mirzam'],
  ]],
  ['cygnus', '백조자리', 'Cygnus', [
    ['deneb', 'sadr', 'albireo'],
    ['fawaris', 'sadr', 'gienah-cyg'],
  ]],
  ['gemini', '쌍둥이자리', 'Gemini', [
    ['castor', 'mebsuta', 'tejat'],
    ['castor', 'pollux', 'wasat', 'alhena'],
    ['mebsuta', 'wasat'],
  ]],
  ['lyra', '거문고자리', 'Lyra', [
    ['vega', 'zeta-lyr', 'sheliak', 'sulafat', 'delta-lyr', 'zeta-lyr'],
  ]],
  ['taurus', '황소자리', 'Taurus', [
    ['elnath', 'ain', 'hyadum-ii', 'hyadum-i', 'theta-tau', 'aldebaran', 'tianguan'],
  ]],
];

export const constellationGroups = constellationFigures.map(([id, name, nameEn, paths]) => ({
  id, name, nameEn,
  segments: paths.flatMap(path => path.slice(1).map((star, index) => [path[index], star])),
}));
