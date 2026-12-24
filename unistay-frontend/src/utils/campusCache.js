// Client-side persistent cache + lightweight static fallback for State > District > City > Area > College dropdowns
// so users in low-internet areas never get stuck on blank or endlessly spinning dropdowns.

const STATES_KEY = "unistay:states:v5";
const DISTRICTS_PREFIX = "unistay:districts:v5:";
const CITIES_KEY = "unistay:cities:v5:";
const AREAS_PREFIX = "unistay:areas:v5:";
const CAMPUSES_PREFIX = "unistay:campuses:v5:";
const TTL_MS = 24 * 60 * 60 * 1000;

export const FALLBACK_STATES = [
  "Andhra Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Delhi", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Odisha", "Puducherry", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

const FALLBACK_STATE_DISTRICTS = {
  karnataka: [
    "Bagalkote", "Ballari", "Belagavi", "Bengaluru Rural", "Bengaluru Urban", "Bidar",
    "Chamarajanagar", "Chikkaballapura", "Chikkamagaluru", "Chitradurga",
    "Dakshina Kannada", "Davanagere", "Dharwad", "Gadag", "Hassan", "Haveri",
    "Kalaburagi", "Kodagu", "Kolar", "Koppal", "Mandya", "Mysuru", "Raichur",
    "Ramanagara", "Shivamogga", "Tumakuru", "Udupi", "Uttara Kannada",
    "Vijayanagara", "Vijayapura", "Yadgir",
  ],
  maharashtra: [
    "Amravati", "Chhatrapati Sambhajinagar", "Jalgaon", "Kolhapur", "Mumbai City",
    "Nagpur", "Nashik", "Pune", "Sangli", "Satara", "Solapur", "Thane",
  ],
  "tamil nadu": [
    "Chengalpattu", "Chennai", "Coimbatore", "Erode", "Kanchipuram", "Kanyakumari",
    "Madurai", "Salem", "Thanjavur", "Tiruchirappalli", "Tirunelveli", "Vellore",
  ],
  telangana: ["Hanumakonda", "Hyderabad", "Karimnagar", "Khammam", "Nizamabad", "Rangareddy"],
  "andhra pradesh": [
    "Anantapur", "Chittoor", "East Godavari", "Guntur", "Kakinada", "Kurnool",
    "NTR", "SPSR Nellore", "Tirupati", "Visakhapatnam",
  ],
  kerala: [
    "Alappuzha", "Ernakulam", "Idukki", "Kannur", "Kasaragod", "Kollam", "Kottayam",
    "Kozhikode", "Malappuram", "Palakkad", "Pathanamthitta", "Thiruvananthapuram",
    "Thrissur", "Wayanad",
  ],
  delhi: ["New Delhi"],
  "west bengal": ["Kolkata", "Paschim Bardhaman"],
};

const FALLBACK_DISTRICT_CITIES = {
  "karnataka|bagalkote": ["Bagalkote"],
  "karnataka|ballari": ["Ballari"],
  "karnataka|belagavi": ["Belagavi"],
  "karnataka|bengaluru rural": ["Devanahalli", "Doddaballapura", "Hoskote", "Nelamangala"],
  "karnataka|bengaluru urban": ["Bengaluru"],
  "karnataka|bidar": ["Bidar"],
  "karnataka|chamarajanagar": ["Chamarajanagar"],
  "karnataka|chikkaballapura": ["Chikkaballapura", "Chintamani"],
  "karnataka|chikkamagaluru": ["Chikkamagaluru"],
  "karnataka|chitradurga": ["Chitradurga"],
  "karnataka|dakshina kannada": ["Bantwal", "Belthangady", "Mangaluru", "Moodbidri", "Puttur", "Sullia"],
  "karnataka|davanagere": ["Davanagere"],
  "karnataka|dharwad": ["Hubballi-Dharwad"],
  "karnataka|gadag": ["Gadag"],
  "karnataka|hassan": ["Arsikere", "Channarayapatna", "Hassan"],
  "karnataka|haveri": ["Haveri"],
  "karnataka|kalaburagi": ["Kalaburagi"],
  "karnataka|kodagu": ["Kushalnagar", "Madikeri"],
  "karnataka|kolar": ["Bangarapet", "KGF", "Kolar"],
  "karnataka|koppal": ["Koppal"],
  "karnataka|mandya": ["Mandya", "Nagamangala"],
  "karnataka|mysuru": ["Mysuru", "Nanjangud"],
  "karnataka|raichur": ["Raichur"],
  "karnataka|ramanagara": ["Bidadi", "Channapatna", "Kanakapura", "Ramanagara"],
  "karnataka|shivamogga": ["Bhadravati", "Sagara", "Shivamogga"],
  "karnataka|tumakuru": ["Sira", "Tiptur", "Tumakuru"],
  "karnataka|udupi": ["Karkala", "Kundapura", "Udupi-Manipal"],
  "karnataka|uttara kannada": ["Bhatkal", "Karwar", "Kumta", "Sirsi"],
  "karnataka|vijayanagara": ["Hosapete"],
  "karnataka|vijayapura": ["Vijayapura"],
  "karnataka|yadgir": ["Yadgir"],
  "maharashtra|mumbai city": ["Mumbai"],
  "maharashtra|thane": ["Navi Mumbai"],
  "maharashtra|pune": ["Pune"],
  "tamil nadu|chennai": ["Chennai"],
  "telangana|hyderabad": ["Hyderabad"],
  "delhi|new delhi": ["Delhi"],
  "west bengal|kolkata": ["Kolkata"],
};

export const FALLBACK_CITIES = [
  "Bengaluru",
  "Chennai",
  "Delhi",
  "Hyderabad",
  "Kolkata",
  "Mangaluru",
  "Moodbidri",
  "Mumbai",
  "Mysuru",
  "Pune",
];

const FALLBACK_CITY_AREAS = {
  bengaluru: [
    "Adugodi", "AECS Layout", "Ashok Nagar", "Attibele", "Attiguppe", "Austin Town",
    "Bagalur", "Banashankari", "Banaswadi", "Bannerghatta Road", "Basavanagudi", "Basaveshwaranagar",
    "Begur", "Bellandur", "Benson Town", "Bidadi", "Bilekahalli", "Bommanahalli",
    "Bommasandra", "Brigade Road", "Brookefield", "BTM Layout", "Chamrajpet", "Chandra Layout",
    "Chickpet", "Cooke Town", "Cox Town", "CV Raman Nagar", "Dasarahalli", "Deepanjali Nagar",
    "Devanahalli", "Doddanekundi", "Domlur", "Ejipura", "Electronic City", "Frazer Town",
    "Gandhi Nagar", "Girinagar", "Gottigere", "HAL", "Hanumanthanagar", "Haralur",
    "HBR Layout", "Hebbagodi", "Hebbal", "Hennur", "Herohalli", "Hessarghatta",
    "Hongasandra", "Hoodi", "Horamavu", "Hosakerehalli", "Hoskote", "Hosur Road",
    "HSR Layout", "Hulimavu", "Indiranagar", "ITPL", "Jakkur", "Jalahalli",
    "Jayanagar", "Jeevan Bhima Nagar", "Jigani", "JP Nagar", "Kadubeesanahalli", "Kadugodi",
    "Kalasipalyam", "Kalyan Nagar", "Kammanahalli", "Kanakapura Road", "Kasavanahalli", "Kasturi Nagar",
    "Kathriguppe", "Kengeri", "Kodigehalli", "Kogilu", "Konanakunte", "Koramangala",
    "KR Puram", "Kudlu Gate", "Kumaraswamy Layout", "Kumbalgodu", "Kundalahalli", "Laggere",
    "Lingarajapuram", "Madiwala", "Magadi Road", "Mahadevapura", "Mahalakshmi Layout", "Majestic",
    "Malleswaram", "Marathahalli", "Mathikere", "MG Road", "MSR Nagar", "Munnekollal",
    "Murugeshpalya", "Mysuru Road", "Nagarbhavi", "Nagawara", "Nandini Layout", "Nayandahalli",
    "Neelasandra", "OMBR Layout", "Padmanabhanagar", "Panathur", "Peenya", "Rajajinagar",
    "Rajarajeshwari Nagar", "Ramamurthy Nagar", "Richmond Town", "Roopena Agrahara", "RT Nagar",
    "Rustam Bagh", "Sadashivanagar", "Sahakara Nagar", "Sanjaynagar", "Sarjapur", "Sarjapur Road",
    "Seshadripuram", "Shanthinagar", "Shivajinagar", "Silk Board", "Singasandra", "Subramanyapura",
    "Sunkadakatte", "Thanisandra", "Thippasandra", "Ulsoor", "Uttarahalli", "Varthur",
    "Vasanth Nagar", "Victoria Layout", "Vidyaranyapura", "Vijayanagar", "Vimanapura", "Vivek Nagar",
    "VV Puram", "Whitefield", "Wilson Garden", "Yelahanka", "Yelahanka New Town", "Yeshwanthpur",
  ],
  moodbidri: ["Mijar", "Moodbidri Town", "Vidyagiri"],
  mysuru: ["Bannimantap", "Bogadi", "Gokulam", "Hebbal", "Hootagalli", "Jayalakshmipuram", "Kuvempunagar", "Nazarbad", "Saraswathipuram", "Vijayanagar", "VV Mohalla"],
  mumbai: ["Airoli", "Andheri", "Bandra", "Borivali", "Chembur", "Colaba", "Dadar", "Fort", "Ghatkopar", "Goregaon", "Juhu", "Kandivali", "Kurla", "Lower Parel", "Malad", "Matunga", "Mulund", "Powai", "Santacruz", "Vashi", "Vile Parle", "Wadala", "Worli"],
  pune: ["Akurdi", "Aundh", "Balewadi", "Baner", "Bavdhan", "Camp", "Chinchwad", "Deccan Gymkhana", "Ganeshkhind", "Hadapsar", "Hinjewadi", "Kalyani Nagar", "Karve Nagar", "Katraj", "Kharadi", "Koregaon Park", "Kothrud", "Magarpatta", "Pashan", "Pimpri", "Shivajinagar", "Viman Nagar", "Wagholi", "Wakad"],
  hyderabad: ["Ameerpet", "Banjara Hills", "Begumpet", "Dilsukhnagar", "Gachibowli", "Habsiguda", "Hitech City", "Jubilee Hills", "Kompally", "Kondapur", "Kukatpally", "LB Nagar", "Madhapur", "Manikonda", "Miyapur", "Secunderabad", "Uppal"],
  chennai: ["Adyar", "Alwarpet", "Ambattur", "Anna Nagar", "Ashok Nagar", "Chromepet", "Egmore", "Guindy", "Kelambakkam", "Kilpauk", "Medavakkam", "Mylapore", "Navalur", "Nungambakkam", "OMR", "Porur", "Sholinganallur", "Tambaram", "Taramani", "Thiruvanmiyur", "T Nagar", "Velachery"],
  delhi: ["Civil Lines", "Connaught Place", "Dwarka", "Greater Kailash", "GTB Nagar", "Hauz Khas", "Janakpuri", "Kalkaji", "Karol Bagh", "Lajpat Nagar", "Laxmi Nagar", "Malviya Nagar", "Mayur Vihar", "Mukherjee Nagar", "North Campus", "Okhla", "Pitampura", "Rajouri Garden", "Rohini", "Saket", "South Campus", "Vasant Kunj"],
  kolkata: ["Alipore", "Ballygunge", "Baranagar", "Behala", "Bhowanipore", "Dum Dum", "Garia", "Howrah", "Jadavpur", "New Town", "Park Street", "Rajarhat", "Salt Lake", "Tollygunge"],
};

const FALLBACK_BLR_COLLEGES = {
  basavanagudi: {
    areaCenter: { latitude: 12.9422, longitude: 77.5738 },
    campuses: [
      { _id: "cat-bit", name: "Bangalore Institute of Technology", latitude: 12.9538, longitude: 77.5737 },
      { _id: "cat-bmsce", name: "BMS College of Engineering", latitude: 12.941, longitude: 77.5655 },
      { _id: "cat-nat", name: "National College Basavanagudi", latitude: 12.9471, longitude: 77.5715 },
    ],
  },
  jayanagar: {
    areaCenter: { latitude: 12.9299, longitude: 77.5838 },
    campuses: [
      { _id: "cat-nmkrv", name: "NMKRV College for Women", latitude: 12.9315, longitude: 77.582 },
      { _id: "cat-jain", name: "Jain University Jayanagar", latitude: 12.9277, longitude: 77.5855 },
    ],
  },
  banashankari: {
    areaCenter: { latitude: 12.9255, longitude: 77.5468 },
    campuses: [
      { _id: "cat-pes", name: "PES University", latitude: 12.9345, longitude: 77.5345 },
      { _id: "cat-dsce", name: "Dayananda Sagar College of Engineering", latitude: 12.9092, longitude: 77.5666 },
    ],
  },
  koramangala: {
    areaCenter: { latitude: 12.9352, longitude: 77.6245 },
    campuses: [
      { _id: "cat-sjmc", name: "St. John's Medical College", latitude: 12.9296, longitude: 77.6203 },
      { _id: "cat-jnc", name: "Jyoti Nivas College", latitude: 12.9341, longitude: 77.6164 },
    ],
  },
  "electronic city": {
    areaCenter: { latitude: 12.8452, longitude: 77.6602 },
    campuses: [
      { _id: "cat-iiitb", name: "IIIT Bangalore", latitude: 12.8449, longitude: 77.6632 },
      { _id: "cat-pesec", name: "PES University Electronic City Campus", latitude: 12.8615, longitude: 77.6647 },
    ],
  },
  yelahanka: {
    areaCenter: { latitude: 13.1007, longitude: 77.5963 },
    campuses: [
      { _id: "cat-nmit", name: "Nitte Meenakshi Institute of Technology", latitude: 13.1295, longitude: 77.5877 },
      { _id: "cat-reva", name: "REVA University", latitude: 13.1169, longitude: 77.6346 },
      { _id: "cat-bmsit", name: "BMS Institute of Technology and Management", latitude: 13.1332, longitude: 77.5674 },
      { _id: "cat-pres", name: "Presidency University", latitude: 13.1718, longitude: 77.536 },
    ],
  },
  malleswaram: {
    areaCenter: { latitude: 13.0055, longitude: 77.5692 },
    campuses: [
      { _id: "cat-iisc", name: "Indian Institute of Science", latitude: 13.0219, longitude: 77.5671 },
    ],
  },
  "msr nagar": {
    areaCenter: { latitude: 13.0306, longitude: 77.5649 },
    campuses: [
      { _id: "cat-msrit", name: "MS Ramaiah Institute of Technology", latitude: 13.0306, longitude: 77.5649 },
    ],
  },
  whitefield: {
    areaCenter: { latitude: 12.9698, longitude: 77.7499 },
    campuses: [
      { _id: "cat-mvj", name: "MVJ College of Engineering", latitude: 12.9841, longitude: 77.7621 },
    ],
  },
  nagarbhavi: {
    areaCenter: { latitude: 12.9592, longitude: 77.5112 },
    campuses: [
      { _id: "cat-bu", name: "Bangalore University", latitude: 12.9445, longitude: 77.5037 },
      { _id: "cat-nlsiu", name: "National Law School of India University", latitude: 12.9531, longitude: 77.5159 },
    ],
  },
  "kumaraswamy layout": {
    areaCenter: { latitude: 12.9088, longitude: 77.5637 },
    campuses: [
      { _id: "cat-dsce", name: "Dayananda Sagar College of Engineering", latitude: 12.9092, longitude: 77.5666 },
    ],
  },
  "hosur road": {
    areaCenter: { latitude: 12.9344, longitude: 77.6062 },
    campuses: [
      { _id: "cat-christ", name: "Christ University", latitude: 12.9344, longitude: 77.6062 },
    ],
  },
  "mysuru road": {
    areaCenter: { latitude: 12.9237, longitude: 77.4987 },
    campuses: [
      { _id: "cat-rvce", name: "RV College of Engineering", latitude: 12.9237, longitude: 77.4987 },
    ],
  },
  brookefield: {
    areaCenter: { latitude: 12.9667, longitude: 77.7176 },
    campuses: [
      { _id: "cat-cmrit", name: "CMR Institute of Technology", latitude: 12.9665, longitude: 77.7121 },
    ],
  },
  marathahalli: {
    areaCenter: { latitude: 12.9591, longitude: 77.6974 },
    campuses: [
      { _id: "cat-nhce", name: "New Horizon College of Engineering", latitude: 12.9336, longitude: 77.6919 },
    ],
  },
  hennur: {
    areaCenter: { latitude: 13.0442, longitude: 77.6431 },
    campuses: [
      { _id: "cat-kjc", name: "Kristu Jayanti College", latitude: 13.0581, longitude: 77.6431 },
    ],
  },
  "kr puram": {
    areaCenter: { latitude: 13.0085, longitude: 77.6959 },
    campuses: [
      { _id: "cat-gcu", name: "Garden City University", latitude: 13.0252, longitude: 77.7056 },
    ],
  },
  "rr nagar": {
    areaCenter: { latitude: 12.9279, longitude: 77.5162 },
    campuses: [
      { _id: "cat-rnsit", name: "RNS Institute of Technology", latitude: 12.9022, longitude: 77.5186 },
    ],
  },
  kengeri: {
    areaCenter: { latitude: 12.9077, longitude: 77.482 },
    campuses: [
      { _id: "cat-christ-k", name: "Christ University Kengeri Campus", latitude: 12.8632, longitude: 77.4378 },
    ],
  },
  peenya: {
    areaCenter: { latitude: 13.0329, longitude: 77.5273 },
    campuses: [
      { _id: "cat-acharya", name: "Acharya Institute of Technology", latitude: 13.0846, longitude: 77.4848 },
    ],
  },
  hebbal: {
    areaCenter: { latitude: 13.0358, longitude: 77.597 },
    campuses: [
      { _id: "cat-uas", name: "University of Agricultural Sciences", latitude: 13.0785, longitude: 77.5794 },
    ],
  },
  "bannerghatta road": {
    areaCenter: { latitude: 12.8935, longitude: 77.5974 },
    campuses: [
      { _id: "cat-iimb", name: "Indian Institute of Management Bangalore", latitude: 12.8957, longitude: 77.6022 },
    ],
  },
  hulimavu: {
    areaCenter: { latitude: 12.8781, longitude: 77.5956 },
    campuses: [
      { _id: "cat-christ-bgr", name: "Christ University Bannerghatta Road", latitude: 12.8781, longitude: 77.5956 },
    ],
  },
  shanthinagar: {
    areaCenter: { latitude: 12.9574, longitude: 77.5955 },
    campuses: [
      { _id: "cat-sju", name: "St. Joseph's University", latitude: 12.9625, longitude: 77.5964 },
    ],
  },
  "gandhi nagar": {
    areaCenter: { latitude: 12.9781, longitude: 77.5777 },
    campuses: [
      { _id: "cat-bcu", name: "Bengaluru City University", latitude: 12.9766, longitude: 77.5861 },
    ],
  },
  "vasanth nagar": {
    areaCenter: { latitude: 12.9899, longitude: 77.5882 },
    campuses: [
      { _id: "cat-mcc", name: "Mount Carmel College", latitude: 12.9899, longitude: 77.5882 },
    ],
  },
  bommanahalli: {
    areaCenter: { latitude: 12.9081, longitude: 77.624 },
    campuses: [
      { _id: "cat-toce", name: "The Oxford College of Engineering", latitude: 12.9038, longitude: 77.6305 },
    ],
  },
  sarjapur: {
    areaCenter: { latitude: 12.8588, longitude: 77.7867 },
    campuses: [
      { _id: "cat-apu", name: "Azim Premji University", latitude: 12.8621, longitude: 77.7916 },
    ],
  },
  attibele: {
    areaCenter: { latitude: 12.7811, longitude: 77.7717 },
    campuses: [
      { _id: "cat-alliance", name: "Alliance University", latitude: 12.7302, longitude: 77.7069 },
    ],
  },
};

function readStorage(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (Date.now() - Number(parsed.ts || 0) > TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeStorage(key, data) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

function cityKey(city) {
  const c = String(city || "").trim().toLowerCase();
  if (c === "bangalore") return "bengaluru";
  if (c === "moodabidri") return "moodbidri";
  if (c === "new delhi") return "delhi";
  return c;
}

const FALLBACK_MOODBIDRI_COLLEGES = {
  __all__: {
    areaCenter: { latitude: 13.0684, longitude: 74.9947 },
    campuses: [
      { _id: "cat-aiet", name: "Alva's Institute of Engineering and Technology", latitude: 13.023614, longitude: 74.967633 },
      { _id: "cat-mite", name: "Mangalore Institute of Technology and Engineering", latitude: 13.05194, longitude: 74.96472 },
      { _id: "cat-alvas-ef", name: "Alva's Education Foundation (Vidyagiri)", latitude: 13.063457, longitude: 74.976774 },
      { _id: "cat-alvas-hom", name: "Alva's Homoeopathic Medical College", latitude: 13.026495, longitude: 74.966358 },
      { _id: "cat-mahaveera", name: "Sri Mahaveera College", latitude: 13.064003, longitude: 75.015352 },
      { _id: "cat-dhaval", name: "Shri Dhaval College", latitude: 13.073487, longitude: 75.00205 },
    ],
  },
  mijar: {
    areaCenter: { latitude: 13.0236, longitude: 74.9676 },
    campuses: [
      { _id: "cat-aiet", name: "Alva's Institute of Engineering and Technology", latitude: 13.023614, longitude: 74.967633 },
      { _id: "cat-mite", name: "Mangalore Institute of Technology and Engineering", latitude: 13.05194, longitude: 74.96472 },
      { _id: "cat-alvas-hom", name: "Alva's Homoeopathic Medical College", latitude: 13.026495, longitude: 74.966358 },
    ],
  },
  vidyagiri: {
    areaCenter: { latitude: 13.0635, longitude: 74.9768 },
    campuses: [
      { _id: "cat-alvas-ef", name: "Alva's Education Foundation (Vidyagiri)", latitude: 13.063457, longitude: 74.976774 },
    ],
  },
  "moodbidri town": {
    areaCenter: { latitude: 13.0684, longitude: 74.9947 },
    campuses: [
      { _id: "cat-mahaveera", name: "Sri Mahaveera College", latitude: 13.064003, longitude: 75.015352 },
      { _id: "cat-dhaval", name: "Shri Dhaval College", latitude: 13.073487, longitude: 75.00205 },
    ],
  },
};

export function getCachedStates() {
  const hit = readStorage(STATES_KEY);
  return Array.isArray(hit) && hit.length > 0 ? hit : FALLBACK_STATES;
}

export function setCachedStates(states) {
  if (Array.isArray(states) && states.length > 0) {
    writeStorage(STATES_KEY, states);
  }
}

export function getCachedDistricts(state) {
  const sk = String(state || "").trim().toLowerCase();
  if (!sk) return [];
  const hit = readStorage(`${DISTRICTS_PREFIX}${sk}`);
  const baseline = FALLBACK_STATE_DISTRICTS[sk] || [];
  if (Array.isArray(hit) && hit.length > 0) return dedupeStrings([...baseline, ...hit]);
  return baseline;
}

export function setCachedDistricts(state, districts) {
  const sk = String(state || "").trim().toLowerCase();
  if (sk && Array.isArray(districts) && districts.length > 0) {
    writeStorage(`${DISTRICTS_PREFIX}${sk}`, dedupeStrings(districts));
  }
}

function cityScopeKey(state, district) {
  return `${String(state || "").trim().toLowerCase()}|${String(district || "").trim().toLowerCase()}`;
}

export function getCachedCities(state = "", district = "") {
  const scope = cityScopeKey(state, district);
  const hit = readStorage(`${CITIES_KEY}${scope}`);
  const baseline =
    state || district ? FALLBACK_DISTRICT_CITIES[scope] || [] : FALLBACK_CITIES;
  if (Array.isArray(hit) && hit.length > 0) {
    return state || district ? dedupeStrings([...baseline, ...hit]) : hit;
  }
  return baseline;
}

export function setCachedCities(cities, state = "", district = "") {
  if (Array.isArray(cities) && cities.length > 0) {
    const scope = cityScopeKey(state, district);
    writeStorage(`${CITIES_KEY}${scope}`, cities);
  }
}

const AREA_ALIASES = {
  "rr nagar": "rajarajeshwari nagar",
  yeswanthpur: "yeshwanthpur",
  malleshwaram: "malleswaram",
  kormangala: "koramangala",
  chamarajpet: "chamrajpet",
  jayanagara: "jayanagar",
};

function normalizeLabel(text) {
  const cleaned = String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?<=\b[\p{L}])\s+(?=[\p{L}]\b)/gu, "");
  return AREA_ALIASES[cleaned] || cleaned;
}

function dedupeStrings(items) {
  const seen = new Map();
  for (const item of items) {
    const clean = String(item || "").trim();
    if (!clean) continue;
    const key = normalizeLabel(clean);
    if (key && !seen.has(key)) seen.set(key, clean);
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

function dedupeCampusList(campuses) {
  const out = [];
  for (const c of campuses) {
    const key = normalizeLabel(String(c?.name || "").replace(/\([^)]*\)/g, " ").replace(/,\s*(bengaluru|bangalore)$/i, ""));
    if (!key) continue;
    const dup = out.some(
      (e) =>
        normalizeLabel(String(e.name || "").replace(/\([^)]*\)/g, " ").replace(/,\s*(bengaluru|bangalore)$/i, "")) === key &&
        Math.abs(Number(e.latitude || 0) - Number(c.latitude || 0)) < 0.01 &&
        Math.abs(Number(e.longitude || 0) - Number(c.longitude || 0)) < 0.01
    );
    if (!dup) out.push(c);
  }
  return out;
}

export function getCachedAreas(city) {
  const ck = cityKey(city);
  if (!ck) return [];
  const hit = readStorage(`${AREAS_PREFIX}${ck}`);
  const baseline = FALLBACK_CITY_AREAS[ck] || [];
  if (Array.isArray(hit) && hit.length > 0) {
    return dedupeStrings([...baseline, ...hit]);
  }
  return baseline;
}

export function setCachedAreas(city, areas) {
  const ck = cityKey(city);
  if (ck && Array.isArray(areas) && areas.length > 0) {
    writeStorage(`${AREAS_PREFIX}${ck}`, dedupeStrings(areas));
  }
}

function fallbackCampusesFor(ck, ak) {
  if (ck === "moodbidri" || ck === "moodabidri") {
    return FALLBACK_MOODBIDRI_COLLEGES[ak || "__all__"] || { campuses: [], areaCenter: null };
  }
  if (!ck || ck === "bengaluru") {
    if (ak) return FALLBACK_BLR_COLLEGES[ak] || FALLBACK_BLR_COLLEGES[normalizeLabel(ak)] || { campuses: [], areaCenter: null };
    const allBlr = Object.values(FALLBACK_BLR_COLLEGES).flatMap((v) => v.campuses);
    return { campuses: dedupeCampusList(allBlr), areaCenter: { latitude: 12.9716, longitude: 77.5946 } };
  }
  return { campuses: [], areaCenter: null };
}

export function getCachedCampuses(city, area = "") {
  const ck = cityKey(city);
  const ak = String(area || "").trim().toLowerCase();
  if (!ck && !ak) return { campuses: [], areaCenter: null };
  const hit = readStorage(`${CAMPUSES_PREFIX}${ck}|${ak}`);
  if (hit && (Array.isArray(hit.campuses) || hit.areaCenter)) {
    return {
      campuses: dedupeCampusList(hit.campuses || []),
      areaCenter: hit.areaCenter || null,
    };
  }
  return fallbackCampusesFor(ck, ak);
}

export function setCachedCampuses(city, area, payload) {
  const ck = cityKey(city);
  const ak = String(area || "").trim().toLowerCase();
  if ((!ck && !ak) || !payload) return;
  if ((payload.campuses || []).length > 0 || payload.areaCenter) {
    writeStorage(`${CAMPUSES_PREFIX}${ck}|${ak}`, {
      campuses: dedupeCampusList(payload.campuses || []),
      areaCenter: payload.areaCenter || null,
    });
  }
}
