// Canonical State -> District -> City mapping covering all 31 Karnataka districts and major India districts/cities.

const CITY_METADATA = [
  // Karnataka (all 31 districts)
  { state: "Karnataka", district: "Bagalkote", city: "Bagalkote", latitude: 16.1691, longitude: 75.6615 },
  { state: "Karnataka", district: "Ballari", city: "Ballari", aliases: ["Bellary"], latitude: 15.1394, longitude: 76.9214 },
  { state: "Karnataka", district: "Belagavi", city: "Belagavi", aliases: ["Belgaum"], latitude: 15.8497, longitude: 74.4977 },
  { state: "Karnataka", district: "Bengaluru Rural", city: "Devanahalli", latitude: 13.2466, longitude: 77.7112 },
  { state: "Karnataka", district: "Bengaluru Rural", city: "Doddaballapura", latitude: 13.2957, longitude: 77.5432 },
  { state: "Karnataka", district: "Bengaluru Rural", city: "Hoskote", latitude: 13.0707, longitude: 77.7981 },
  { state: "Karnataka", district: "Bengaluru Rural", city: "Nelamangala", latitude: 13.0998, longitude: 77.3936 },
  { state: "Karnataka", district: "Bengaluru Urban", city: "Bengaluru", aliases: ["Bangalore"], latitude: 12.9716, longitude: 77.5946 },
  { state: "Karnataka", district: "Bidar", city: "Bidar", latitude: 17.9104, longitude: 77.5199 },
  { state: "Karnataka", district: "Chamarajanagar", city: "Chamarajanagar", latitude: 11.9261, longitude: 76.9437 },
  { state: "Karnataka", district: "Chikkaballapura", city: "Chikkaballapura", latitude: 13.4355, longitude: 77.7315 },
  { state: "Karnataka", district: "Chikkaballapura", city: "Chintamani", latitude: 13.4018, longitude: 78.0551 },
  { state: "Karnataka", district: "Chikkamagaluru", city: "Chikkamagaluru", aliases: ["Chikmagalur"], latitude: 13.3161, longitude: 75.772 },
  { state: "Karnataka", district: "Chitradurga", city: "Chitradurga", latitude: 14.2251, longitude: 76.398 },
  { state: "Karnataka", district: "Dakshina Kannada", city: "Bantwal", latitude: 12.8906, longitude: 75.0338 },
  { state: "Karnataka", district: "Dakshina Kannada", city: "Belthangady", latitude: 12.9889, longitude: 75.2768 },
  { state: "Karnataka", district: "Dakshina Kannada", city: "Mangaluru", aliases: ["Mangalore"], latitude: 12.9141, longitude: 74.856 },
  { state: "Karnataka", district: "Dakshina Kannada", city: "Moodbidri", aliases: ["Moodabidri"], latitude: 13.0684, longitude: 74.9947, areas: ["Mijar", "Moodbidri Town", "Vidyagiri"] },
  { state: "Karnataka", district: "Dakshina Kannada", city: "Puttur", latitude: 12.7598, longitude: 75.2026 },
  { state: "Karnataka", district: "Dakshina Kannada", city: "Sullia", latitude: 12.5637, longitude: 75.3879 },
  { state: "Karnataka", district: "Davanagere", city: "Davanagere", latitude: 14.4644, longitude: 75.9218 },
  { state: "Karnataka", district: "Dharwad", city: "Hubballi-Dharwad", aliases: ["Hubballi", "Hubli", "Dharwad"], latitude: 15.3647, longitude: 75.124 },
  { state: "Karnataka", district: "Gadag", city: "Gadag", latitude: 15.4315, longitude: 75.6355 },
  { state: "Karnataka", district: "Hassan", city: "Arsikere", latitude: 13.3137, longitude: 76.2557 },
  { state: "Karnataka", district: "Hassan", city: "Channarayapatna", latitude: 12.9016, longitude: 76.3886 },
  { state: "Karnataka", district: "Hassan", city: "Hassan", latitude: 13.0072, longitude: 76.0962 },
  { state: "Karnataka", district: "Haveri", city: "Haveri", latitude: 14.7951, longitude: 75.3991 },
  { state: "Karnataka", district: "Kalaburagi", city: "Kalaburagi", aliases: ["Gulbarga"], latitude: 17.3297, longitude: 76.8343 },
  { state: "Karnataka", district: "Kodagu", city: "Kushalnagar", latitude: 12.4601, longitude: 75.9592 },
  { state: "Karnataka", district: "Kodagu", city: "Madikeri", aliases: ["Mercara"], latitude: 12.4244, longitude: 75.7382 },
  { state: "Karnataka", district: "Kolar", city: "Bangarapet", latitude: 12.9908, longitude: 78.1778 },
  { state: "Karnataka", district: "Kolar", city: "KGF", latitude: 12.9587, longitude: 78.2735 },
  { state: "Karnataka", district: "Kolar", city: "Kolar", latitude: 13.1362, longitude: 78.1292 },
  { state: "Karnataka", district: "Koppal", city: "Koppal", latitude: 15.3547, longitude: 76.1548 },
  { state: "Karnataka", district: "Mandya", city: "Mandya", latitude: 12.5218, longitude: 76.8951 },
  { state: "Karnataka", district: "Mandya", city: "Nagamangala", latitude: 12.8211, longitude: 76.7547 },
  { state: "Karnataka", district: "Mysuru", city: "Mysuru", aliases: ["Mysore"], latitude: 12.2958, longitude: 76.6394 },
  { state: "Karnataka", district: "Mysuru", city: "Nanjangud", latitude: 12.1195, longitude: 76.6805 },
  { state: "Karnataka", district: "Raichur", city: "Raichur", latitude: 16.212, longitude: 77.3439 },
  { state: "Karnataka", district: "Ramanagara", city: "Bidadi", latitude: 12.7988, longitude: 77.3827 },
  { state: "Karnataka", district: "Ramanagara", city: "Channapatna", latitude: 12.6518, longitude: 77.2067 },
  { state: "Karnataka", district: "Ramanagara", city: "Kanakapura", latitude: 12.5462, longitude: 77.4198 },
  { state: "Karnataka", district: "Ramanagara", city: "Ramanagara", latitude: 12.715, longitude: 77.2813 },
  { state: "Karnataka", district: "Shivamogga", city: "Bhadravati", latitude: 13.8485, longitude: 75.705 },
  { state: "Karnataka", district: "Shivamogga", city: "Sagara", latitude: 14.167, longitude: 75.0294 },
  { state: "Karnataka", district: "Shivamogga", city: "Shivamogga", aliases: ["Shimoga"], latitude: 13.9299, longitude: 75.5681 },
  { state: "Karnataka", district: "Tumakuru", city: "Sira", latitude: 13.741, longitude: 76.9041 },
  { state: "Karnataka", district: "Tumakuru", city: "Tiptur", latitude: 13.256, longitude: 76.4774 },
  { state: "Karnataka", district: "Tumakuru", city: "Tumakuru", aliases: ["Tumkur"], latitude: 13.3379, longitude: 77.1173 },
  { state: "Karnataka", district: "Udupi", city: "Karkala", latitude: 13.215, longitude: 74.996 },
  { state: "Karnataka", district: "Udupi", city: "Kundapura", latitude: 13.6315, longitude: 74.6915 },
  { state: "Karnataka", district: "Udupi", city: "Udupi-Manipal", aliases: ["Udupi", "Manipal"], latitude: 13.3409, longitude: 74.7421 },
  { state: "Karnataka", district: "Uttara Kannada", city: "Bhatkal", latitude: 13.9873, longitude: 74.5579 },
  { state: "Karnataka", district: "Uttara Kannada", city: "Karwar", latitude: 14.8136, longitude: 74.1297 },
  { state: "Karnataka", district: "Uttara Kannada", city: "Kumta", latitude: 14.4281, longitude: 74.4189 },
  { state: "Karnataka", district: "Uttara Kannada", city: "Sirsi", latitude: 14.6196, longitude: 74.8354 },
  { state: "Karnataka", district: "Vijayanagara", city: "Hosapete", aliases: ["Hospet"], latitude: 15.2689, longitude: 76.3909 },
  { state: "Karnataka", district: "Vijayapura", city: "Vijayapura", aliases: ["Bijapur"], latitude: 16.8302, longitude: 75.71 },
  { state: "Karnataka", district: "Yadgir", city: "Yadgir", latitude: 16.7705, longitude: 77.1376 },

  // Tamil Nadu & Puducherry
  { state: "Tamil Nadu", district: "Chengalpattu", city: "Chengalpattu", latitude: 12.6819, longitude: 79.9888 },
  { state: "Tamil Nadu", district: "Chennai", city: "Chennai", latitude: 13.0827, longitude: 80.2707 },
  { state: "Tamil Nadu", district: "Coimbatore", city: "Coimbatore", latitude: 11.0168, longitude: 76.9558 },
  { state: "Tamil Nadu", district: "Erode", city: "Erode", latitude: 11.341, longitude: 77.7172 },
  { state: "Tamil Nadu", district: "Kanchipuram", city: "Kanchipuram", latitude: 12.8342, longitude: 79.7036 },
  { state: "Tamil Nadu", district: "Kanyakumari", city: "Nagercoil", latitude: 8.1833, longitude: 77.4119 },
  { state: "Tamil Nadu", district: "Madurai", city: "Madurai", latitude: 9.9252, longitude: 78.1198 },
  { state: "Tamil Nadu", district: "Salem", city: "Salem", latitude: 11.6643, longitude: 78.146 },
  { state: "Tamil Nadu", district: "Thanjavur", city: "Thanjavur", latitude: 10.787, longitude: 79.1378 },
  { state: "Tamil Nadu", district: "Tiruchirappalli", city: "Tiruchirappalli", aliases: ["Trichy"], latitude: 10.7905, longitude: 78.7047 },
  { state: "Tamil Nadu", district: "Tirunelveli", city: "Tirunelveli", latitude: 8.7139, longitude: 77.7567 },
  { state: "Tamil Nadu", district: "Vellore", city: "Vellore", latitude: 12.9165, longitude: 79.1325 },
  { state: "Puducherry", district: "Puducherry", city: "Puducherry", aliases: ["Pondicherry"], latitude: 11.9416, longitude: 79.8083 },

  // Telangana & Andhra Pradesh
  { state: "Telangana", district: "Hanumakonda", city: "Warangal", latitude: 17.9689, longitude: 79.5941 },
  { state: "Telangana", district: "Hyderabad", city: "Hyderabad", latitude: 17.385, longitude: 78.4867 },
  { state: "Telangana", district: "Karimnagar", city: "Karimnagar", latitude: 18.4386, longitude: 79.1288 },
  { state: "Telangana", district: "Khammam", city: "Khammam", latitude: 17.2473, longitude: 80.1514 },
  { state: "Telangana", district: "Nizamabad", city: "Nizamabad", latitude: 18.6725, longitude: 78.0941 },
  { state: "Telangana", district: "Rangareddy", city: "Gachibowli-Shamshabad", latitude: 17.35, longitude: 78.38 },
  { state: "Andhra Pradesh", district: "Anantapur", city: "Anantapur", latitude: 14.6819, longitude: 77.6006 },
  { state: "Andhra Pradesh", district: "Chittoor", city: "Chittoor", latitude: 13.2172, longitude: 79.1003 },
  { state: "Andhra Pradesh", district: "East Godavari", city: "Rajahmundry", latitude: 17.0005, longitude: 81.804 },
  { state: "Andhra Pradesh", district: "Guntur", city: "Guntur", latitude: 16.3067, longitude: 80.4365 },
  { state: "Andhra Pradesh", district: "Kakinada", city: "Kakinada", latitude: 16.9891, longitude: 82.2475 },
  { state: "Andhra Pradesh", district: "Kurnool", city: "Kurnool", latitude: 15.8281, longitude: 78.0373 },
  { state: "Andhra Pradesh", district: "NTR", city: "Vijayawada", latitude: 16.5062, longitude: 80.648 },
  { state: "Andhra Pradesh", district: "SPSR Nellore", city: "Nellore", latitude: 14.4426, longitude: 79.9865 },
  { state: "Andhra Pradesh", district: "Tirupati", city: "Tirupati", latitude: 13.6288, longitude: 79.4192 },
  { state: "Andhra Pradesh", district: "Visakhapatnam", city: "Visakhapatnam", aliases: ["Vizag"], latitude: 17.6868, longitude: 83.2185 },

  // Kerala (all 14 districts)
  { state: "Kerala", district: "Alappuzha", city: "Alappuzha", latitude: 9.4981, longitude: 76.3388 },
  { state: "Kerala", district: "Ernakulam", city: "Kochi", aliases: ["Cochin"], latitude: 9.9312, longitude: 76.2673 },
  { state: "Kerala", district: "Idukki", city: "Thodupuzha", latitude: 9.8959, longitude: 76.7184 },
  { state: "Kerala", district: "Kannur", city: "Kannur", latitude: 11.8745, longitude: 75.3704 },
  { state: "Kerala", district: "Kasaragod", city: "Kasaragod", latitude: 12.4996, longitude: 74.9869 },
  { state: "Kerala", district: "Kollam", city: "Kollam", latitude: 8.8932, longitude: 76.6141 },
  { state: "Kerala", district: "Kottayam", city: "Kottayam", latitude: 9.5916, longitude: 76.5222 },
  { state: "Kerala", district: "Kozhikode", city: "Kozhikode", aliases: ["Calicut"], latitude: 11.2588, longitude: 75.7804 },
  { state: "Kerala", district: "Malappuram", city: "Malappuram", latitude: 11.051, longitude: 76.0711 },
  { state: "Kerala", district: "Palakkad", city: "Palakkad", latitude: 10.7867, longitude: 76.6548 },
  { state: "Kerala", district: "Pathanamthitta", city: "Pathanamthitta", latitude: 9.2648, longitude: 76.787 },
  { state: "Kerala", district: "Thiruvananthapuram", city: "Thiruvananthapuram", aliases: ["Trivandrum"], latitude: 8.5241, longitude: 76.9366 },
  { state: "Kerala", district: "Thrissur", city: "Thrissur", latitude: 10.5276, longitude: 76.2144 },
  { state: "Kerala", district: "Wayanad", city: "Kalpetta", latitude: 11.6103, longitude: 76.0828 },

  // Maharashtra & Goa
  { state: "Maharashtra", district: "Amravati", city: "Amravati", latitude: 20.932, longitude: 77.7523 },
  { state: "Maharashtra", district: "Chhatrapati Sambhajinagar", city: "Chhatrapati Sambhajinagar", aliases: ["Aurangabad"], latitude: 19.8762, longitude: 75.3433 },
  { state: "Maharashtra", district: "Jalgaon", city: "Jalgaon", latitude: 21.0077, longitude: 75.5626 },
  { state: "Maharashtra", district: "Kolhapur", city: "Kolhapur", latitude: 16.705, longitude: 74.2433 },
  { state: "Maharashtra", district: "Mumbai City", city: "Mumbai", latitude: 19.076, longitude: 72.8777 },
  { state: "Maharashtra", district: "Nagpur", city: "Nagpur", latitude: 21.1458, longitude: 79.0882 },
  { state: "Maharashtra", district: "Nashik", city: "Nashik", latitude: 19.9975, longitude: 73.7898 },
  { state: "Maharashtra", district: "Pune", city: "Pune", latitude: 18.5204, longitude: 73.8567 },
  { state: "Maharashtra", district: "Sangli", city: "Sangli", latitude: 16.8524, longitude: 74.5815 },
  { state: "Maharashtra", district: "Satara", city: "Satara", latitude: 17.6805, longitude: 74.0183 },
  { state: "Maharashtra", district: "Solapur", city: "Solapur", latitude: 17.6599, longitude: 75.9064 },
  { state: "Maharashtra", district: "Thane", city: "Navi Mumbai", latitude: 19.033, longitude: 73.0297 },
  { state: "Goa", district: "North Goa", city: "Goa", aliases: ["Panaji"], latitude: 15.4909, longitude: 73.8278 },
  { state: "Goa", district: "South Goa", city: "Margao", latitude: 15.2832, longitude: 73.9862 },

  // Delhi NCR & North
  { state: "Delhi", district: "New Delhi", city: "Delhi", aliases: ["New Delhi"], latitude: 28.6139, longitude: 77.209 },
  { state: "Uttar Pradesh", district: "Gautam Buddha Nagar", city: "Noida", latitude: 28.5355, longitude: 77.391 },
  { state: "Haryana", district: "Gurugram", city: "Gurugram", aliases: ["Gurgaon"], latitude: 28.4595, longitude: 77.0266 },
  { state: "Uttar Pradesh", district: "Ghaziabad", city: "Ghaziabad", latitude: 28.6692, longitude: 77.4538 },
  { state: "Haryana", district: "Faridabad", city: "Faridabad", latitude: 28.4089, longitude: 77.3178 },
  { state: "Chandigarh", district: "Chandigarh", city: "Chandigarh", latitude: 30.7333, longitude: 76.7794 },
  { state: "Punjab", district: "Ludhiana", city: "Ludhiana", latitude: 30.901, longitude: 75.8573 },
  { state: "Punjab", district: "Amritsar", city: "Amritsar", latitude: 31.634, longitude: 74.8723 },
  { state: "Punjab", district: "Jalandhar", city: "Jalandhar", latitude: 31.326, longitude: 75.5762 },
  { state: "Punjab", district: "Patiala", city: "Patiala", latitude: 30.3398, longitude: 76.3869 },
  { state: "Uttarakhand", district: "Dehradun", city: "Dehradun", latitude: 30.3165, longitude: 78.0322 },
  { state: "Uttarakhand", district: "Haridwar", city: "Roorkee", latitude: 29.8543, longitude: 77.888 },
  { state: "Himachal Pradesh", district: "Shimla", city: "Shimla", latitude: 31.1048, longitude: 77.1734 },
  { state: "Jammu and Kashmir", district: "Jammu", city: "Jammu", latitude: 32.7266, longitude: 74.857 },
  { state: "Jammu and Kashmir", district: "Srinagar", city: "Srinagar", latitude: 34.0837, longitude: 74.7973 },

  // Rajasthan
  { state: "Rajasthan", district: "Jaipur", city: "Jaipur", latitude: 26.9124, longitude: 75.7873 },
  { state: "Rajasthan", district: "Jodhpur", city: "Jodhpur", latitude: 26.2389, longitude: 73.0243 },
  { state: "Rajasthan", district: "Udaipur", city: "Udaipur", latitude: 24.5854, longitude: 73.7125 },
  { state: "Rajasthan", district: "Kota", city: "Kota", latitude: 25.2138, longitude: 75.8648 },
  { state: "Rajasthan", district: "Ajmer", city: "Ajmer", latitude: 26.4499, longitude: 74.6399 },
  { state: "Rajasthan", district: "Bikaner", city: "Bikaner", latitude: 28.0229, longitude: 73.3119 },

  // Uttar Pradesh
  { state: "Uttar Pradesh", district: "Lucknow", city: "Lucknow", latitude: 26.8467, longitude: 80.9462 },
  { state: "Uttar Pradesh", district: "Kanpur Nagar", city: "Kanpur", latitude: 26.4499, longitude: 80.3319 },
  { state: "Uttar Pradesh", district: "Varanasi", city: "Varanasi", latitude: 25.3176, longitude: 82.9739 },
  { state: "Uttar Pradesh", district: "Prayagraj", city: "Prayagraj", aliases: ["Allahabad"], latitude: 25.4358, longitude: 81.8463 },
  { state: "Uttar Pradesh", district: "Agra", city: "Agra", latitude: 27.1767, longitude: 78.0081 },
  { state: "Uttar Pradesh", district: "Meerut", city: "Meerut", latitude: 28.9845, longitude: 77.7064 },
  { state: "Uttar Pradesh", district: "Aligarh", city: "Aligarh", latitude: 27.8974, longitude: 78.088 },
  { state: "Uttar Pradesh", district: "Bareilly", city: "Bareilly", latitude: 28.367, longitude: 79.4304 },
  { state: "Uttar Pradesh", district: "Gorakhpur", city: "Gorakhpur", latitude: 26.7606, longitude: 83.3732 },

  // Madhya Pradesh & Chhattisgarh
  { state: "Madhya Pradesh", district: "Bhopal", city: "Bhopal", latitude: 23.2599, longitude: 77.4126 },
  { state: "Madhya Pradesh", district: "Indore", city: "Indore", latitude: 22.7196, longitude: 75.8577 },
  { state: "Madhya Pradesh", district: "Gwalior", city: "Gwalior", latitude: 26.2183, longitude: 78.1828 },
  { state: "Madhya Pradesh", district: "Jabalpur", city: "Jabalpur", latitude: 23.1815, longitude: 79.9864 },
  { state: "Chhattisgarh", district: "Raipur", city: "Raipur", latitude: 21.2514, longitude: 81.6296 },

  // Gujarat
  { state: "Gujarat", district: "Ahmedabad", city: "Ahmedabad", latitude: 23.0225, longitude: 72.5714 },
  { state: "Gujarat", district: "Gandhinagar", city: "Gandhinagar", latitude: 23.2156, longitude: 72.6369 },
  { state: "Gujarat", district: "Surat", city: "Surat", latitude: 21.1702, longitude: 72.8311 },
  { state: "Gujarat", district: "Vadodara", city: "Vadodara", latitude: 22.3072, longitude: 73.1812 },
  { state: "Gujarat", district: "Rajkot", city: "Rajkot", latitude: 22.3039, longitude: 70.8022 },

  // East & North-East
  { state: "West Bengal", district: "Kolkata", city: "Kolkata", latitude: 22.5726, longitude: 88.3639 },
  { state: "West Bengal", district: "Paschim Bardhaman", city: "Durgapur", latitude: 23.5204, longitude: 87.3119 },
  { state: "Odisha", district: "Khordha", city: "Bhubaneswar", latitude: 20.2961, longitude: 85.8245 },
  { state: "Odisha", district: "Cuttack", city: "Cuttack", latitude: 20.4625, longitude: 85.883 },
  { state: "Odisha", district: "Sundargarh", city: "Rourkela", latitude: 22.2604, longitude: 84.8536 },
  { state: "Bihar", district: "Patna", city: "Patna", latitude: 25.5941, longitude: 85.1376 },
  { state: "Jharkhand", district: "Ranchi", city: "Ranchi", latitude: 23.3441, longitude: 85.3096 },
  { state: "Jharkhand", district: "East Singhbhum", city: "Jamshedpur", latitude: 22.8046, longitude: 86.2029 },
  { state: "Assam", district: "Kamrup Metropolitan", city: "Guwahati", latitude: 26.1445, longitude: 91.7362 },
  { state: "Manipur", district: "Imphal West", city: "Imphal", latitude: 24.817, longitude: 93.9368 },
  { state: "Meghalaya", district: "East Khasi Hills", city: "Shillong", latitude: 25.5788, longitude: 91.8933 },
  { state: "Tripura", district: "West Tripura", city: "Agartala", latitude: 23.8315, longitude: 91.2868 },
];

const BY_CITY_KEY = new Map();
for (const entry of CITY_METADATA) {
  BY_CITY_KEY.set(entry.city.toLowerCase(), entry);
  for (const alias of entry.aliases || []) {
    BY_CITY_KEY.set(alias.toLowerCase(), entry);
  }
}

function getCityMeta(city) {
  return BY_CITY_KEY.get(String(city || "").trim().toLowerCase()) || null;
}

function getCuratedStates() {
  return Array.from(new Set(CITY_METADATA.map((c) => c.state))).sort((a, b) => a.localeCompare(b));
}

function getCuratedDistricts(state) {
  const s = String(state || "").trim().toLowerCase();
  const rows = s ? CITY_METADATA.filter((c) => c.state.toLowerCase() === s) : CITY_METADATA;
  return Array.from(new Set(rows.map((c) => c.district))).sort((a, b) => a.localeCompare(b));
}

function getCuratedCities({ state = "", district = "" } = {}) {
  const s = String(state || "").trim().toLowerCase();
  const d = String(district || "").trim().toLowerCase();
  const rows = CITY_METADATA.filter(
    (c) => (!s || c.state.toLowerCase() === s) && (!d || c.district.toLowerCase() === d)
  );
  return Array.from(new Set(rows.map((c) => c.city))).sort((a, b) => a.localeCompare(b));
}

module.exports = {
  CITY_METADATA,
  getCityMeta,
  getCuratedStates,
  getCuratedDistricts,
  getCuratedCities,
};
