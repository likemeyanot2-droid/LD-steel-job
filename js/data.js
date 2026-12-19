// Shared data, seed records, storage helpers, and image compression for LD Steel Jobs

const CATS = [
  ["Engineering Jobs", "helmet", "Steel Engineer,Mechanical Engineer,Electrical Engineer,Production Engineer,Metallurgical Engineer,Civil Engineer,Structural Engineer,Welding Engineer,Quality Control Engineer,Maintenance Engineer,Instrumentation Engineer,Automation Engineer,Design Engineer"],
  ["Production Jobs", "factory", "Steel Plant Manager,Factory Manager,Production Manager,Operations Manager,Maintenance Manager,Project Manager,Shift In-charge,Production Supervisor,Maintenance Supervisor,Workshop Supervisor,Site Supervisor"],
  ["Welding Jobs", "welder", "MIG Welder,TIG Welder,ARC Welder,Gas Welder,Pipe Welder,Structural Welder,Welding Technician,Gas Cutter,Boilermaker,Welding Helper"],
  ["Fitter & Fabrication", "wrench", "Mechanical Fitter,Fabricator,Pattern Marker,Hydraulic Technician,Pneumatic Technician,Electrical Technician,Rigger,Millwright,Plumber,Instrument Technician"],
  ["Machine Operators", "gear", "Furnace Operator,Induction Furnace Operator,Electric Arc Furnace Operator,Rolling Mill Operator,Crane Operator,EOT Operator,Forklift Operator,CNC Operator,Lathe Machine Operator,Hydraulic Press Operator,Boiler Operator,CCM Operator,Shredder Plant Operator"],
  ["Quality & Safety", "shield", "Quality Control Inspector,Quality Assurance Officer,Safety Officer,Safety Supervisor,Environmental Officer,Metallurgist,Laboratory Technician,NDT Technician,Calibration Technician"],
  ["Scrap Industry", "cycle", "Scrap Procurement Manager,Scrap Buyer,Scrap Purchase Executive,Scrap Sales Manager,Scrap Trader,Ferrous Scrap Trader,Scrap Yard Manager,Scrap Sorting Supervisor,Scrap Grading Specialist"],
  ["Import & Export", "globe", "Import Manager,Export Manager,Export Documentation Officer,International Sales Manager,Global Sourcing Manager,Trade Compliance Officer,Steel Commodity Broker,Shipping Documentation Executive"],
  ["Logistics & Transport", "truck", "Logistics Manager,Supply Chain Manager,Shipping Manager,Freight Forwarding Executive,Customs Clearance Executive,CHA,Transport Manager,Warehouse Manager,Dispatch Manager,Fleet Operations Manager"],
  ["Labour & Helpers", "hat", "Skilled Labour,Semi-Skilled Labour,Unskilled Labour,Contract Workers,Factory Workers,Helpers,Machine Helpers,Fitter Helpers,Crane Helpers,Loading and Unloading Workers,Weight Bridge Operator,Security Guard,Fireman,Moulder,Melter,Accounts Executive,Marketing Executive"]
].map(c => ({ n: c[0], i: c[1], t: c[2].split(",") }));

const TITLES = CATS.flatMap((c, i) => c.t.map(t => [t, i]));
const STATES = "Odisha,Jharkhand,Chhattisgarh,West Bengal,Andhra Pradesh,Punjab,Haryana,Gujarat,Maharashtra,Tamil Nadu,Karnataka,Other".split(",");
const CITIES = ["Jamshedpur", "Bhilai", "Rourkela", "Durgapur", "Bokaro", "Visakhapatnam", "Kalinganagar", "Angul", "Ludhiana", "Raipur", "Mandi Gobindgarh", "Pune", "Ahmedabad", "Coimbatore", "Panipat", "Bengaluru"];

const LOC_HUBS = [
  { city: "Jamshedpur", state: "Jharkhand", img: "images/plant-campus.jpg" },
  { city: "Bhilai", state: "Chhattisgarh", img: "images/banner-plant-night.jpg" },
  { city: "Rourkela", state: "Odisha", img: "images/hero-steel-plant.jpg" },
  { city: "Durgapur", state: "West Bengal", img: "images/banner-coils.jpg" },
  { city: "Bokaro", state: "Jharkhand", img: "images/steel-hiring.jpg" },
  { city: "Visakhapatnam", state: "Andhra Pradesh", img: "images/plant-campus.jpg" },
  { city: "Kalinganagar", state: "Odisha", img: "images/banner-post-job.jpg" },
  { city: "Angul", state: "Odisha", img: "images/banner-plant-night.jpg" },
  { city: "Ludhiana", state: "Punjab", img: "images/hero-steel-plant.jpg" },
  { city: "Raipur", state: "Chhattisgarh", img: "images/steel-hiring.jpg" },
  { city: "Pune", state: "Maharashtra", img: "images/banner-coils.jpg" },
  { city: "Ahmedabad", state: "Gujarat", img: "images/banner-post-job.jpg" }
];

const ST = ["Applied", "Under Review", "Shortlisted", "Interview", "Offered", "Hired", "Rejected", "Withdrawn"];
const TYPES = ["Permanent", "Temporary", "Contract", "Project-Based"];
const SHIFTS = ["Day Shift", "Night Shift", "Rotational Shift (8 hrs)", "12-Hour Shift", "General Shift"];
const EDUS = ["Any / 8th-10th", "10th / 12th Pass", "ITI / NCVT", "Diploma", "B.Tech / B.E.", "Graduate / Post-Graduate"];
const BENEFITS = ["PF / ESI", "Free Accommodation", "Canteen / Meals", "Overtime Paid", "Safety Gear (PPE)", "Transport Facility"];
const DOCS_REQ = ["Aadhaar Card", "PAN Card", "Bank Passbook", "Education / ITI Certificate", "Experience Letter", "Medical Fitness Certificate"];
const POP = ["Welder", "Fitter", "Mechanical Engineer", "CNC Operator", "Plant Supervisor"];

const STORAGE_KEY = "ldsteeljobs_v3";
const WIN = 6e5;
let D = null;

const today = (offset = 0) => new Date(Date.now() - offset * 864e5).toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 10);
const jobCatIdx = title => {
  const found = TITLES.find(a => a[0].toLowerCase() === String(title || "").toLowerCase());
  return found ? found[1] : 9;
};

async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, "0")).join("");
}

function saveDB() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(D));
    return true;
  } catch (e) {
    if (typeof toast === "function") toast("Browser storage full — try a smaller file.");
    return false;
  }
}

function seedJobs() {
  const rows = [
    ["MIG Welder", "Jindal Fab Works", "Fabrication & Welding", "Ludhiana", "Punjab", 18000, 26000, 2, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "ITI / NCVT", "MIG Welding, 6G Pipe, Reading Drawings", "Fabrication Shop", "Immediate", ["PF / ESI", "Safety Gear (PPE)", "Overtime Paid"], ["Aadhaar Card", "Education / ITI Certificate", "Experience Letter"], "Rajesh Sharma", "+91 98150 11223", "hr@jindalfab.in", "Walk-in + Welding Test", "Focal Point Phase V, Ludhiana"],
    ["Mechanical Engineer", "Bharat Steel Rolling", "Steel & Rolling Mills", "Raipur", "Chhattisgarh", 35000, 55000, 4, "Permanent", "Direct", 1, "General Shift", "B.Tech / B.E.", "Rolling Mill Maintenance, AutoCAD, Preventive Maintenance", "Rolling Mill", "Within 15 days", ["PF / ESI", "Free Accommodation", "Canteen / Meals"], ["Aadhaar Card", "PAN Card", "Education / ITI Certificate", "Experience Letter"], "Anil Verma", "+91 94252 44556", "careers@bharatsteel.in", "Technical + HR Interview", "Siltara Industrial Area, Raipur"],
    ["Crane Operator", "Mandi Ispat", "Integrated Steel Plant", "Mandi Gobindgarh", "Punjab", 20000, 28000, 3, "Permanent", "Direct", 1, "12-Hour Shift", "10th / 12th Pass", "EOT Crane, Overhead Crane, Load Handling", "Melting & Casting", "Immediate", ["PF / ESI", "Free Accommodation", "Overtime Paid", "Safety Gear (PPE)"], ["Aadhaar Card", "Bank Passbook", "Experience Letter"], "Harpreet Singh", "+91 98761 33445", "hr@mandiispat.in", "Walk-in + Practical Test", "G.T. Road Industrial Zone, Mandi Gobindgarh"],
    ["Skilled Labour", "Shree Contractors", "Industrial Contracting", "Ahmedabad", "Gujarat", 14000, 18000, 1, "Contract", "Contract", 0, "Day Shift", "Any / 8th-10th", "Material Handling, Grinding, Plant Cleaning", "General Plant", "Immediate", ["Free Accommodation", "Safety Gear (PPE)", "Overtime Paid"], ["Aadhaar Card", "Bank Passbook"], "Mahesh Patel", "+91 98250 77889", "shreecontract@gmail.com", "Walk-in at Gate", "Vatva GIDC Phase II, Ahmedabad"],
    ["CNC Operator", "Precision Metals", "Precision Machining", "Pune", "Maharashtra", 22000, 32000, 2, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "ITI / NCVT", "CNC Turning, Fanuc Control, Vernier & Micrometer", "Machining Shop", "Within 7 days", ["PF / ESI", "Canteen / Meals", "Transport Facility"], ["Aadhaar Card", "PAN Card", "Education / ITI Certificate"], "Sneha Kulkarni", "+91 97654 22110", "jobs@precisionmetals.in", "Skill Test + Interview", "Bhosari MIDC, Pune"],
    ["Safety Officer", "Eastern Alloys", "Alloys & HSE", "Jamshedpur", "Jharkhand", 30000, 45000, 3, "Permanent", "Direct", 1, "General Shift", "Diploma", "Industrial Safety, PPE Audit, Fire & Hazard Control", "HSE Department", "Within 15 days", ["PF / ESI", "Free Accommodation", "Canteen / Meals", "Safety Gear (PPE)"], ["Aadhaar Card", "PAN Card", "Education / ITI Certificate", "Experience Letter"], "S. K. Mishra", "+91 94311 66778", "safety.hr@easternalloys.in", "Phone + Plant Interview", "Adityapur Industrial Area, Jamshedpur"],
    ["Scrap Buyer", "Haryana Recyclers", "Ferrous Scrap & Recycling", "Panipat", "Haryana", 25000, 40000, 2, "Permanent", "Direct", 0, "Day Shift", "Graduate / Post-Graduate", "Ferrous Scrap Grading, HMS 1 & 2, Vendor Negotiation", "Scrap Yard", "Immediate", ["PF / ESI", "Transport Facility"], ["Aadhaar Card", "PAN Card", "Bank Passbook"], "Vikas Malik", "+91 98120 99001", "hr@haryanarecyclers.in", "Direct Interview", "Sanoli Road Scrap Hub, Panipat"],
    ["Electrical Technician", "Southern Forge", "Forging & Electrical", "Coimbatore", "Tamil Nadu", 19000, 27000, 2, "Temporary", "Direct", 1, "Rotational Shift (8 hrs)", "ITI / NCVT", "HT/LT Panel, Motor Winding, PLC Troubleshooting", "Electrical Maintenance", "Immediate", ["PF / ESI", "Canteen / Meals", "Safety Gear (PPE)"], ["Aadhaar Card", "Education / ITI Certificate", "Experience Letter"], "Karthik R.", "+91 98422 55443", "hr@southernforge.in", "Practical + HR Round", "Kurichi SIDCO, Coimbatore"],
    ["Furnace Operator", "Hind Induction", "Induction Melting", "Raipur", "Chhattisgarh", 21000, 30000, 3, "Permanent", "Direct", 1, "12-Hour Shift", "10th / 12th Pass", "Induction Furnace Melting, Temperature Control, Lining Check", "Induction Furnace", "Immediate", ["PF / ESI", "Free Accommodation", "Safety Gear (PPE)", "Overtime Paid"], ["Aadhaar Card", "Medical Fitness Certificate", "Experience Letter"], "Deepak Tiwari", "+91 93001 88776", "plant@hindinduction.in", "Walk-in at Plant", "Urla Industrial Complex, Raipur"],
    ["Helpers", "Apex Labour Supply", "Plant Workforce Supply", "Bengaluru", "Karnataka", 12000, 15000, 0, "Contract", "Contract", 0, "Day Shift", "Any / 8th-10th", "Loading, Unloading, Helper Support", "Dispatch & Yard", "Immediate", ["Free Accommodation", "Safety Gear (PPE)"], ["Aadhaar Card", "Bank Passbook"], "Ramesh Gowda", "+91 99001 23456", "apexlabour@gmail.com", "Walk-in", "Peenya Industrial Area, Bengaluru"],
    ["Production Supervisor", "Kalinga Steel & Power", "Steel, Power & Mining", "Kalinganagar", "Odisha", 32000, 48000, 4, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "Diploma", "Blast Furnace Operations, Shift Handling, Safety Compliance", "Blast Furnace", "Within 7 days", ["PF / ESI", "Free Accommodation", "Canteen / Meals", "Transport Facility"], ["Aadhaar Card", "PAN Card", "Education / ITI Certificate", "Experience Letter"], "Prashant Das", "+91 94370 11220", "hr@kalingasteel.in", "Plant Interview", "Kalinganagar Industrial Complex, Jajpur"],
    ["Quality Control Inspector", "Utkal Ispat Works", "Steel & Metals", "Rourkela", "Odisha", 24000, 36000, 2, "Permanent", "Direct", 1, "General Shift", "Diploma", "Ultrasonic Testing, Spectrometer Check, Mill QA", "Quality Assurance Lab", "Immediate", ["PF / ESI", "Canteen / Meals", "Safety Gear (PPE)"], ["Aadhaar Card", "Education / ITI Certificate", "Experience Letter"], "S. Mohanty", "+91 94371 88442", "qa@utkalworks.in", "Technical Interview", "Kalunga Industrial Estate, Rourkela"],
    ["Mechanical Fitter", "Chhattisgarh Heavy Fab", "Heavy Fabrication", "Bhilai", "Chhattisgarh", 20000, 29000, 3, "Permanent", "Direct", 1, "Day Shift", "ITI / NCVT", "Structural Fitting, Blueprint Reading, Flange Alignment", "Fabrication Bay", "Immediate", ["PF / ESI", "Free Accommodation", "Overtime Paid", "Safety Gear (PPE)"], ["Aadhaar Card", "Education / ITI Certificate", "Experience Letter"], "Rakesh Sahu", "+91 98261 45123", "hr@cgheavyfab.in", "Walk-in + Fitter Test", "Heavy Industrial Area, Bhilai"],
    ["Metallurgical Engineer", "Bengal Alloy Steels", "Alloy & Specialty Steel", "Durgapur", "West Bengal", 38000, 58000, 4, "Permanent", "Direct", 1, "General Shift", "B.Tech / B.E.", "Heat Treatment, Steel Chemistry, CCM Control", "SMS & Metallurgy", "Within 15 days", ["PF / ESI", "Free Accommodation", "Canteen / Meals"], ["Aadhaar Card", "PAN Card", "Education / ITI Certificate", "Experience Letter"], "Arindam Sen", "+91 94340 77112", "careers@bengalalloy.in", "Technical + HR Round", "Angadpur Industrial Zone, Durgapur"],
    ["Maintenance Engineer", "Bokaro Steel Craft", "Steel & Manufacturing", "Bokaro", "Jharkhand", 28000, 42000, 3, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "B.Tech / B.E.", "Hydraulics, Gearbox Maintenance, Rolling Stand Alignment", "Mechanical Maintenance", "Immediate", ["PF / ESI", "Free Accommodation", "Safety Gear (PPE)"], ["Aadhaar Card", "PAN Card", "Education / ITI Certificate"], "Manoj Kumar", "+91 94313 55221", "hr@bokarocraft.in", "Phone + Plant Interview", "Balidih Industrial Area, Bokaro"],
    ["Logistics Manager", "Coastal Steel Terminal", "Steel Logistics & Port", "Visakhapatnam", "Andhra Pradesh", 36000, 54000, 5, "Permanent", "Direct", 1, "General Shift", "Graduate / Post-Graduate", "Coil Dispatch, Rake Loading, Fleet & Warehouse Ops", "Dispatch & Port Yard", "Within 15 days", ["PF / ESI", "Canteen / Meals", "Transport Facility"], ["Aadhaar Card", "PAN Card", "Experience Letter"], "Srinivas Rao", "+91 98481 33009", "logistics@coastalsteel.in", "HR + Operations Interview", "Autonagar Industrial Estate, Visakhapatnam"]
  ];

  return rows.map((r, i) => ({
    id: uid(),
    title: r[0],
    cat: jobCatIdx(r[0]),
    company: r[1],
    sector: r[2],
    city: r[3],
    state: r[4],
    min: r[5],
    max: r[6],
    exp: r[7],
    type: r[8],
    hire: r[9],
    v: !!r[10],
    owner: "seed",
    vac: 5,
    shift: r[11],
    hours: r[11].includes("12") ? "12 hrs / 6 days" : "8 hrs / 6 days",
    edu: r[12],
    skills: r[13],
    dept: r[14],
    joining: r[15],
    deadline: today(-20 - i),
    benefits: r[16],
    docsReq: r[17],
    hrName: r[18],
    hrPhone: r[19],
    hrEmail: r[20],
    interviewMode: r[21],
    address: r[22],
    desc: `Hiring experienced and reliable ${r[0]} for ${r[14]} operations at ${r[1]}, ${r[3]}. Candidate must follow plant safety protocols at all times. Safety gear and proper onboarding provided.`,
    date: today(i % 10),
    open: true
  }));
}

async function initDB() {
  try {
    D = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    D = null;
  }

  if (!D) {
    // Migrate existing user accounts/jobs from v2 if present
    let prev = null;
    try { prev = JSON.parse(localStorage.getItem("ldsteeljobs_v2")); } catch (e) {}

    D = {
      users: (prev && Array.isArray(prev.users) && prev.users.length) ? prev.users : [
        {
          id: "admin",
          role: "admin",
          name: "Administrator",
          email: "admin@ldsteeljobs.in",
          pw: await sha256("admin@ldsteeljobs.inAdmin@123")
        }
      ],
      jobs: seedJobs(),
      apps: (prev && Array.isArray(prev.apps)) ? prev.apps : [],
      saved: (prev && Array.isArray(prev.saved)) ? prev.saved : [],
      inquiries: (prev && Array.isArray(prev.inquiries)) ? prev.inquiries : [],
      me: prev ? prev.me : null,
      rl: {}
    };
    saveDB();
  }
  return D;
}

const currentUser = () => D.users.find(u => u.id === D.me) || null;
const findJob = id => D.jobs.find(j => j.id === id) || null;
const liveJobs = () => D.jobs.filter(j => j.open);
const jobCat = j => typeof j.cat === "number" ? j.cat : jobCatIdx(j.title);

const jobVerified = j => {
  if (j.owner === "seed") return !!j.v;
  const owner = D.users.find(u => u.id === j.owner);
  return owner ? owner.vs === "Verified" : false;
};

const companyPhoto = j => {
  if (j.owner === "seed") return "";
  const owner = D.users.find(u => u.id === j.owner);
  return owner?.photo || "";
};

const getQuery = () => new URLSearchParams(location.search);

function compressPhoto(file, maxSize = 240, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      return reject(new Error("Please select an image file (JPG, PNG, or WebP)."));
    }
    if (file.size > 8 * 1024 * 1024) {
      return reject(new Error("Image must be under 8 MB."));
    }
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("Could not process this image."));
      img.src = ev.target.result;
    };
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

function readResumeSmall(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (!/\.(pdf|docx|doc)$/i.test(file.name) || file.size > 2 * 1024 * 1024) {
      return reject(new Error("Resume must be PDF or DOCX under 2 MB."));
    }
    if (file.size > 350 * 1024) return resolve({ name: file.name, data: "" });
    const r = new FileReader();
    r.onload = () => resolve({ name: file.name, data: String(r.result || "") });
    r.onerror = () => resolve({ name: file.name, data: "" });
    r.readAsDataURL(file);
  });
}
