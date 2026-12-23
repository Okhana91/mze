/* ადგილები, საიდანაც მზეს ვუყურებთ. kind: ბუნების ტიპი ეზოსთვის. */
const PLACES = [
  { id: 'ge', name: 'საქართველო', in: 'საქართველოში', city: 'თბილისი', cityIn: 'თბილისში', lat: 41.72, lon: 44.79, tz: 'Asia/Tbilisi', kind: 'snow' },
  { id: 'gb', name: 'დიდი ბრიტანეთი', in: 'დიდ ბრიტანეთში', city: 'ლონდონი', cityIn: 'ლონდონში', lat: 51.51, lon: -0.13, tz: 'Europe/London', kind: 'mild' },
  { id: 'us', name: 'აშშ', in: 'აშშ-ში', city: 'ნიუ-იორკი', cityIn: 'ნიუ-იორკში', lat: 40.71, lon: -74.01, tz: 'America/New_York', kind: 'snow' },
  { id: 'au', name: 'ავსტრალია', in: 'ავსტრალიაში', city: 'სიდნეი', cityIn: 'სიდნეიში', lat: -33.87, lon: 151.21, tz: 'Australia/Sydney', kind: 'mild' },
  { id: 'br', name: 'ბრაზილია', in: 'ბრაზილიაში', city: 'რიო-დე-ჟანეირო', cityIn: 'რიო-დე-ჟანეიროში', lat: -22.91, lon: -43.17, tz: 'America/Sao_Paulo', kind: 'tropic' },
  { id: 'de', name: 'გერმანია', in: 'გერმანიაში', city: 'ბერლინი', cityIn: 'ბერლინში', lat: 52.52, lon: 13.40, tz: 'Europe/Berlin', kind: 'snow' },
  { id: 'eg', name: 'ეგვიპტე', in: 'ეგვიპტეში', city: 'კაირო', cityIn: 'კაიროში', lat: 30.04, lon: 31.24, tz: 'Africa/Cairo', kind: 'desert' },
  { id: 'es', name: 'ესპანეთი', in: 'ესპანეთში', city: 'მადრიდი', cityIn: 'მადრიდში', lat: 40.42, lon: -3.70, tz: 'Europe/Madrid', kind: 'mild' },
  { id: 'th', name: 'ტაილანდი', in: 'ტაილანდში', city: 'ბანგკოკი', cityIn: 'ბანგკოკში', lat: 13.76, lon: 100.50, tz: 'Asia/Bangkok', kind: 'tropic' },
  { id: 'tr', name: 'თურქეთი', in: 'თურქეთში', city: 'სტამბოლი', cityIn: 'სტამბოლში', lat: 41.01, lon: 28.98, tz: 'Europe/Istanbul', kind: 'snow' },
  { id: 'jp', name: 'იაპონია', in: 'იაპონიაში', city: 'ტოკიო', cityIn: 'ტოკიოში', lat: 35.68, lon: 139.69, tz: 'Asia/Tokyo', kind: 'mild' },
  { id: 'is', name: 'ისლანდია', in: 'ისლანდიაში', city: 'რეიკიავიკი', cityIn: 'რეიკიავიკში', lat: 64.15, lon: -21.94, tz: 'Atlantic/Reykjavik', kind: 'north' },
  { id: 'it', name: 'იტალია', in: 'იტალიაში', city: 'რომი', cityIn: 'რომში', lat: 41.90, lon: 12.50, tz: 'Europe/Rome', kind: 'mild' },
  { id: 'ke', name: 'კენია', in: 'კენიაში', city: 'ნაირობი', cityIn: 'ნაირობში', lat: -1.29, lon: 36.82, tz: 'Africa/Nairobi', kind: 'tropic' },
  { id: 'no', name: 'ნორვეგია', in: 'ნორვეგიაში', city: 'ტრომსე', cityIn: 'ტრომსეში', lat: 69.65, lon: 18.96, tz: 'Europe/Oslo', kind: 'north' },
  { id: 'pl', name: 'პოლონეთი', in: 'პოლონეთში', city: 'ვარშავა', cityIn: 'ვარშავაში', lat: 52.23, lon: 21.01, tz: 'Europe/Warsaw', kind: 'snow' },
  { id: 'ae', name: 'საამიროები', in: 'საამიროებში', city: 'დუბაი', cityIn: 'დუბაიში', lat: 25.20, lon: 55.27, tz: 'Asia/Dubai', kind: 'desert' },
  { id: 'gr', name: 'საბერძნეთი', in: 'საბერძნეთში', city: 'ათენი', cityIn: 'ათენში', lat: 37.98, lon: 23.73, tz: 'Europe/Athens', kind: 'mild' },
  { id: 'fr', name: 'საფრანგეთი', in: 'საფრანგეთში', city: 'პარიზი', cityIn: 'პარიზში', lat: 48.86, lon: 2.35, tz: 'Europe/Paris', kind: 'mild' },
  { id: 'za', name: 'სამხრეთ აფრიკა', in: 'სამხრეთ აფრიკაში', city: 'კეიპტაუნი', cityIn: 'კეიპტაუნში', lat: -33.92, lon: 18.42, tz: 'Africa/Johannesburg', kind: 'mild' },
];
// საქართველოს სხვა ქალაქები (კოორდინატები: GeoNames). land = რომელი ქვეყანა მოინიშნოს გლობუსზე, pin = რა ეწეროს ნიშანს
for (const [id, city, cityIn, lat, lon, kind] of [
  ['ambrolauri', 'ამბროლაური', 'ამბროლაურში', 42.52, 43.16], ['akhaltsikhe', 'ახალციხე', 'ახალციხეში', 41.64, 42.98], ['batumi', 'ბათუმი', 'ბათუმში', 41.64, 41.63, 'mild'],
  ['gori', 'გორი', 'გორში', 41.98, 44.12], ['zugdidi', 'ზუგდიდი', 'ზუგდიდში', 42.51, 41.87], ['telavi', 'თელავი', 'თელავში', 41.92, 45.47],
  ['mestia', 'მესტია', 'მესტიაში', 43.05, 42.73], ['mtskheta', 'მცხეთა', 'მცხეთაში', 41.85, 44.72], ['ozurgeti', 'ოზურგეთი', 'ოზურგეთში', 41.92, 42.01],
  ['rustavi', 'რუსთავი', 'რუსთავში', 41.55, 44.99], ['sokhumi', 'სოხუმი', 'სოხუმში', 43.01, 40.99, 'mild'], ['stepantsminda', 'სტეფანწმინდა', 'სტეფანწმინდაში', 42.66, 44.64],
  ['poti', 'ფოთი', 'ფოთში', 42.15, 41.67, 'mild'], ['kutaisi', 'ქუთაისი', 'ქუთაისში', 42.27, 42.69], ['tskhinvali', 'ცხინვალი', 'ცხინვალში', 42.23, 43.97],
]) PLACES.push({ ...PLACES[0], id: 'ge-' + id, land: 'ge', pin: city, city, cityIn, lat, lon, kind: kind || 'snow' });
if (typeof module !== 'undefined') module.exports = PLACES;
