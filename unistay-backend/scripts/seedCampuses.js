require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Campus = require("../models/Campus");
const { geocodeIndia } = require("../utils/geocode");
const { getCityMeta } = require("../utils/campusCatalog");

// queries: tried in order until one is found.
// manual: { lat, lng } only if all queries fail (copy from Google Maps or OpenStreetMap).
const COLLEGES = [
  // Bengaluru Central, South & West
  { name: "Bangalore Institute of Technology", shortNames: ["BIT"], area: "Basavanagudi", city: "Bengaluru",
    queries: ["Bangalore Institute of Technology, Krishna Rajendra Road, Bengaluru"] },
  { name: "BMS College of Engineering", shortNames: ["BMSCE", "BMS"], area: "Basavanagudi", city: "Bengaluru",
    queries: ["BMS College of Engineering", "BMS College of Engineering Bangalore", "BMSCE Bengaluru"] },
  { name: "National College Basavanagudi", shortNames: ["National College"], area: "Basavanagudi", city: "Bengaluru",
    queries: ["National College, Basavanagudi, Bengaluru"] },
  { name: "NMKRV College for Women", shortNames: ["NMKRV"], area: "Jayanagar", city: "Bengaluru",
    queries: ["NMKRV College", "N.M.K.R.V. College for Women", "NMKRV College for Women Jayanagar"] },
  { name: "Jain University Jayanagar", shortNames: ["Jain University", "JU"], area: "Jayanagar", city: "Bengaluru",
    queries: ["Jain University, Jayanagar, Bengaluru", "Jain Deemed-to-be University Jayanagar Bengaluru"] },
  { name: "Dayananda Sagar College of Engineering", shortNames: ["DSCE", "Dayananda Sagar"], area: "Banashankari", city: "Bengaluru",
    queries: ["Dayananda Sagar College of Engineering, Kumaraswamy Layout, Bengaluru"] },
  { name: "PES University", shortNames: ["PES", "PESU"], area: "Banashankari", city: "Bengaluru",
    queries: ["PES University", "PES University Banashankari"] },
  { name: "Bangalore University", shortNames: ["BU", "Jnana Bharathi"], area: "Nagarbhavi", city: "Bengaluru",
    queries: ["Bangalore University, Jnana Bharathi, Bengaluru"] },
  { name: "National Law School of India University", shortNames: ["NLSIU"], area: "Nagarbhavi", city: "Bengaluru",
    queries: ["National Law School of India University, Nagarbhavi, Bengaluru"] },
  { name: "Dr. Ambedkar Institute of Technology", shortNames: ["Dr AIT", "AIT"], area: "Nagarbhavi", city: "Bengaluru",
    queries: ["Dr. Ambedkar Institute of Technology, Mallathahalli, Bengaluru"] },
  { name: "RV College of Engineering", shortNames: ["RVCE", "RV"], area: "Mysuru Road", city: "Bengaluru",
    queries: ["R V College of Engineering, Mysore Road, Bengaluru", "RV College of Engineering Bengaluru"] },
  { name: "RV University", shortNames: ["RVU"], area: "Mysuru Road", city: "Bengaluru",
    queries: ["RV University, Mysuru Road, Bengaluru"] },
  { name: "RNS Institute of Technology", shortNames: ["RNSIT", "RNS Institute of Technology (Bangarappa Nagara)", "RNS Institute of Technology, Bengaluru"], area: "RR Nagar", city: "Bengaluru",
    manual: { lat: 12.9017846, lng: 77.5183793 } },
  { name: "JSS Academy of Technical Education", shortNames: ["JSSATE"], area: "Kengeri", city: "Bengaluru",
    queries: ["JSS Academy of Technical Education, Uttarahalli-Kengeri Road, Bengaluru"] },
  { name: "Christ University Kengeri Campus", shortNames: ["Christ Kengeri"], area: "Kengeri", city: "Bengaluru",
    queries: ["Christ University Kengeri Campus, Bengaluru"] },
  { name: "Bengaluru City University", shortNames: ["BCU", "Central College"], area: "Shivajinagar", city: "Bengaluru",
    queries: ["Bengaluru City University, Central College Campus, Bengaluru"] },
  { name: "St. Joseph's University", shortNames: ["SJU", "St Josephs"], area: "Shanthinagar", city: "Bengaluru",
    queries: ["St. Joseph's University, Langford Road, Bengaluru"] },
  { name: "Mount Carmel College", shortNames: ["MCC"], area: "Shivajinagar", city: "Bengaluru",
    queries: ["Mount Carmel College, Vasanth Nagar, Bengaluru"] },

  // Bengaluru South-East & Electronic City
  { name: "Christ University", shortNames: ["Christ"], area: "Hosur Road", city: "Bengaluru",
    queries: ["Christ University, Hosur Road, Bengaluru"] },
  { name: "Christ University Bannerghatta Road", shortNames: ["Christ BGR"], area: "Bannerghatta Road", city: "Bengaluru",
    queries: ["Christ University Bannerghatta Road Campus, Bengaluru"] },
  { name: "Indian Institute of Management Bangalore", shortNames: ["IIMB", "IIM Bangalore"], area: "Bannerghatta Road", city: "Bengaluru",
    queries: ["Indian Institute of Management Bangalore, Bannerghatta Road"] },
  { name: "St. John's Medical College", shortNames: ["St Johns", "SJMC"], area: "Koramangala", city: "Bengaluru",
    queries: ["St. John's Medical College, Koramangala, Bengaluru", "St. John's National Academy of Health Sciences, Bengaluru"] },
  { name: "Jyoti Nivas College", shortNames: ["JNC"], area: "Koramangala", city: "Bengaluru",
    queries: ["Jyoti Nivas College, Koramangala, Bengaluru"] },
  { name: "Oxford College of Engineering", shortNames: ["TOCE", "Oxford"], area: "Bommanahalli", city: "Bengaluru",
    queries: ["The Oxford College of Engineering, Bommanahalli, Bengaluru"] },
  { name: "IIIT Bangalore", shortNames: ["IIITB"], area: "Electronic City", city: "Bengaluru",
    queries: ["International Institute of Information Technology Bangalore", "IIIT Bangalore, Electronic City"] },
  { name: "PES University Electronic City Campus", shortNames: ["PES EC"], area: "Electronic City", city: "Bengaluru",
    manual: { lat: 12.8615, lng: 77.6647 } },
  { name: "Xavier Institute of Management & Entrepreneurship", shortNames: ["XIME"], area: "Electronic City", city: "Bengaluru",
    queries: ["XIME, Electronic City Phase 2, Bengaluru"] },
  { name: "Dayananda Sagar University", shortNames: ["DSU", "Dayananda Sagar University (Harohalli taluk)"], area: "Electronic City", city: "Bengaluru",
    manual: { lat: 12.65954, lng: 77.4507652 } },
  { name: "Azim Premji University", shortNames: ["APU"], area: "Sarjapur Road", city: "Bengaluru",
    queries: ["Azim Premji University, Sarjapura, Bengaluru"] },
  { name: "Alliance University", shortNames: ["Alliance", "Alliance University (Kammasandra Agrahara)"], area: "Attibele", city: "Bengaluru",
    manual: { lat: 12.7297587, lng: 77.7087603 } },

  // Bengaluru North & East
  { name: "Indian Institute of Science", shortNames: ["IISc"], area: "Malleswaram", city: "Bengaluru",
    queries: ["Indian Institute of Science, Bengaluru"] },
  { name: "MS Ramaiah Institute of Technology", shortNames: ["MSRIT", "RIT", "Ramaiah"], area: "MSR Nagar", city: "Bengaluru",
    queries: ["M S Ramaiah Institute of Technology, Bengaluru"] },
  { name: "MS Ramaiah University of Applied Sciences", shortNames: ["MSRUAS"], area: "MSR Nagar", city: "Bengaluru",
    queries: ["M. S. Ramaiah University of Applied Sciences, Peenya, Bengaluru"] },
  { name: "Acharya Institute of Technology", shortNames: ["AIT", "Acharya"], area: "Peenya", city: "Bengaluru",
    queries: ["Acharya Institute of Technology, Soladevanahalli, Bengaluru"] },
  { name: "University of Agricultural Sciences", shortNames: ["UAS", "GKVK"], area: "Hebbal", city: "Bengaluru",
    queries: ["University of Agricultural Sciences, GKVK, Hebbal, Bengaluru"] },
  { name: "Kristu Jayanti College", shortNames: ["KJC"], area: "Hennur", city: "Bengaluru",
    queries: ["Kristu Jayanti College, Kothanur, Bengaluru"] },
  { name: "REVA University", shortNames: ["REVA"], area: "Yelahanka", city: "Bengaluru",
    queries: ["REVA University, Kattigenahalli, Yelahanka, Bengaluru"] },
  { name: "Nitte Meenakshi Institute of Technology", shortNames: ["NMIT"], area: "Yelahanka", city: "Bengaluru",
    queries: ["Nitte Meenakshi Institute of Technology, Yelahanka, Bengaluru"] },
  { name: "BMS Institute of Technology and Management", shortNames: ["BMSIT"], area: "Yelahanka", city: "Bengaluru",
    queries: ["BMS Institute of Technology and Management, Yelahanka, Bengaluru"] },
  { name: "Presidency University", shortNames: ["Presidency"], area: "Yelahanka", city: "Bengaluru",
    queries: ["Presidency University, Itgalpur, Rajanakunte, Bengaluru"] },
  { name: "Sir M. Visvesvaraya Institute of Technology", shortNames: ["Sir MVIT", "MVIT"], area: "Yelahanka", city: "Bengaluru",
    queries: ["Sir M Visvesvaraya Institute of Technology, Hunasamaranahalli, Bengaluru"] },
  { name: "CMR Institute of Technology", shortNames: ["CMRIT"], area: "Brookefield", city: "Bengaluru",
    queries: ["CMR Institute of Technology, AECS Layout, Brookefield, Bengaluru"] },
  { name: "New Horizon College of Engineering", shortNames: ["NHCE"], area: "Marathahalli", city: "Bengaluru",
    queries: ["New Horizon College of Engineering, Bellandur, Marathahalli, Bengaluru"] },
  { name: "MVJ College of Engineering", shortNames: ["MVJCE"], area: "Whitefield", city: "Bengaluru",
    queries: ["MVJ College of Engineering, Whitefield, Bengaluru"] },
  { name: "Garden City University", shortNames: ["GCU"], area: "KR Puram", city: "Bengaluru",
    queries: ["Garden City University, Old Madras Road, Bengaluru"] },
  { name: "Cambridge Institute of Technology", shortNames: ["CiTech"], area: "KR Puram", city: "Bengaluru",
    queries: ["Cambridge Institute of Technology, K R Puram, Bengaluru"] },

  // Across India & Moodbidri
  { name: "Alva's Institute of Engineering and Technology", shortNames: ["AIET", "Alvas Institute of Technology", "Alva's Institute of Technology Moodbidri"], area: "Mijar", city: "Moodbidri", district: "Dakshina Kannada", state: "Karnataka",
    manual: { lat: 13.023614, lng: 74.967633 } },
  { name: "Mangalore Institute of Technology and Engineering", shortNames: ["MITE", "MITE Moodbidri"], area: "Mijar", city: "Moodbidri", district: "Dakshina Kannada", state: "Karnataka",
    manual: { lat: 13.05194, lng: 74.96472 } },
  { name: "Alva's Education Foundation (Vidyagiri)", shortNames: ["Alvas College", "Alvas Vidyagiri"], area: "Vidyagiri", city: "Moodbidri", district: "Dakshina Kannada", state: "Karnataka",
    manual: { lat: 13.063457, lng: 74.976774 } },
  { name: "Alva's Homoeopathic Medical College", shortNames: ["Alvas Homoeopathic", "Alva's Homeopathy College"], area: "Mijar", city: "Moodbidri", district: "Dakshina Kannada", state: "Karnataka",
    manual: { lat: 13.026495, lng: 74.966358 } },
  { name: "Sri Mahaveera College", shortNames: ["Mahaveera College Moodbidri"], area: "Moodbidri Town", city: "Moodbidri", district: "Dakshina Kannada", state: "Karnataka",
    manual: { lat: 13.064003, lng: 75.015352 } },
  { name: "Shri Dhaval College", shortNames: ["Dhaval College Moodbidri"], area: "Moodbidri Town", city: "Moodbidri", district: "Dakshina Kannada", state: "Karnataka",
    manual: { lat: 13.073487, lng: 75.00205 } },
  { name: "University of Mysuru", shortNames: ["UOM"], area: "Mysuru", city: "Mysuru",
    queries: ["University of Mysore, Mysuru"] },
  { name: "IIT Madras", shortNames: ["IITM"], area: "Chennai (Adyar)", city: "Chennai",
    queries: ["Indian Institute of Technology Madras, Chennai"] },
  { name: "Anna University", shortNames: ["Anna Univ", "CEG"], area: "Chennai (Guindy)", city: "Chennai",
    queries: ["Anna University, Guindy, Chennai"] },
  { name: "Savitribai Phule Pune University", shortNames: ["SPPU", "Pune University"], area: "Pune (Ganeshkhind)", city: "Pune",
    queries: ["Savitribai Phule Pune University, Pune"] },
  { name: "COEP Technological University", shortNames: ["COEP"], area: "Pune (Shivajinagar)", city: "Pune",
    queries: ["College of Engineering Pune, Shivajinagar, Pune"] },
  { name: "IIT Bombay", shortNames: ["IITB"], area: "Mumbai (Powai)", city: "Mumbai",
    queries: ["Indian Institute of Technology Bombay, Powai, Mumbai"] },
  { name: "University of Delhi North Campus", shortNames: ["DU North", "Delhi University"], area: "Delhi (North Campus)", city: "New Delhi",
    queries: ["University of Delhi, North Campus, Delhi"] },
  { name: "IIIT Hyderabad", shortNames: ["IIITH"], area: "Hyderabad (Gachibowli)", city: "Hyderabad",
    queries: ["International Institute of Information Technology, Gachibowli, Hyderabad"] },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  await connectDB();

  for (const c of COLLEGES) {
    let lat = null;
    let lng = null;
    let matched = "";
    const isBengaluru = c.city === "Bengaluru";

    if (c.manual) {
      lat = c.manual.lat;
      lng = c.manual.lng;
      matched = "(typed in by hand)";
    } else {
      for (const q of c.queries) {
        const hits = await geocodeIndia(q, 3).catch(() => []);
        await sleep(300);
        const hit = hits.find(
          (h) => !isBengaluru || (h.latitude > 12.65 && h.latitude < 13.35 && h.longitude > 77.25 && h.longitude < 78.0)
        );
        if (hit) {
          lat = hit.latitude;
          lng = hit.longitude;
          matched = `${hit.name}  [query: ${q}]`;
          break;
        }
      }
    }

    if (lat === null) {
      console.log(`NOT FOUND: ${c.name}. Add manual: { lat, lng } or use the Admin Campus screen.`);
      continue;
    }

    const meta = getCityMeta(c.city || "Bengaluru");
    await Campus.updateOne(
      { name: c.name },
      {
        name: c.name,
        shortNames: c.shortNames,
        area: c.area,
        city: c.city || "Bengaluru",
        district: c.district || meta?.district || "",
        state: c.state || meta?.state || "",
        latitude: lat,
        longitude: lng,
      },
      { upsert: true }
    );
    console.log(`${c.name} (${c.area}): ${lat}, ${lng}`);
    console.log(`   matched: ${matched}`);
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
