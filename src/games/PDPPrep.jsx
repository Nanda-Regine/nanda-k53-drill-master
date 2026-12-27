import { useState, useEffect, useCallback } from 'react';
import T from '../theme.js';
import { awardBadge } from '../components/Badges.jsx';
import { prepareAll, shuffleCopy } from '../utils/quizHelpers.js';
import { recordResult } from '../utils/progressHistory.js';
import { recordAnswer } from '../utils/spacedRepetition.js';
import { recordGameAnswer } from '../utils/masteryStore.js';

// ── Question Bank ─────────────────────────────────────────────────────────────
// 6 modules × ~17 questions = 100 questions total

const MODULES = [
  { id: 'legislation', label: 'Legislation & PDP Law', icon: '📋' },
  { id: 'dangerous',   label: 'Dangerous Goods',       icon: '☢️' },
  { id: 'accidents',   label: 'Accident Procedures',   icon: '🚨' },
  { id: 'vehicle',     label: 'Vehicle Inspections',   icon: '🔧' },
  { id: 'passengers',  label: 'Passenger Safety',      icon: '🚌' },
  { id: 'economy',     label: 'Economical Driving',    icon: '⛽' },
];

const QUESTIONS = [
  // ── LEGISLATION (17) ──────────────────────────────────────────────────────
  { id: 'leg01', module: 'legislation', q: 'What does PDP stand for?', options: ['Professional Driving Permit','Public Driver Pass','Premium Driver Permit','Provisional Driving Pass'], answer: 0 },
  { id: 'leg02', module: 'legislation', q: 'A PDP is required to drive which of the following?', options: ['A light motor vehicle','A minibus taxi with paying passengers','A private bakkie','A motorcycle'], answer: 1 },
  { id: 'leg03', module: 'legislation', q: 'A PrDP (professional driving permit) is valid for a maximum of:', options: ['12 months','24 months','36 months','60 months'], answer: 1 },
  { id: 'leg04', module: 'legislation', q: 'Where do you apply for a PrDP in South Africa?', options: ['At a Driving Licence Testing Centre (DLTC)','At any SAPS police station','At the Post Office','At a private driving school'], answer: 0 },
  { id: 'leg05', module: 'legislation', q: 'A driver transporting goods exceeding what mass requires a PDP?', options: ['1 000 kg','3 500 kg','500 kg','750 kg'], answer: 1 },
  { id: 'leg06', module: 'legislation', q: 'PDP holders who transport learners must be at least how old?', options: ['18','21','25','30'], answer: 1 },
  { id: 'leg07', module: 'legislation', q: 'Which Act governs the PDP requirement?', options: ['National Road Traffic Act 93 of 1996','Road Transportation Act','Public Transport Act','Motor Vehicle Act'], answer: 0 },
  { id: 'leg08', module: 'legislation', q: 'In addition to a medical certificate, a PrDP application requires:', options: ['A police clearance / criminal record check','A letter from your employer','Ten years of accident-free driving','Proof of vehicle ownership'], answer: 0 },
  { id: 'leg09', module: 'legislation', q: 'A PrDP (professional driving permit) is required to drive a vehicle that:', options: ['Carries passengers or goods for reward, or transports dangerous goods','Has a trailer attached','Is older than 10 years','Is registered in another province'], answer: 0 },
  { id: 'leg10', module: 'legislation', q: 'Driving a vehicle that requires a PrDP without holding one is:', options: ['An offence — the driver and the operator can both be prosecuted','Allowed if you hold a normal driving licence','Only an offence for dangerous goods','Allowed within your home province'], answer: 0 },
  { id: 'leg11', module: 'legislation', q: 'A driver\'s professional driving card must be carried:', options: ['Only when crossing provincial borders','At all times while driving professionally','Only when transporting dangerous goods','At home, available on request'], answer: 1 },
  { id: 'leg12', module: 'legislation', q: 'What medical proof is required for a PrDP application?', options: ['A medical certificate from a registered medical practitioner (MED form), recently dated','No medical certificate is needed','A dental clearance','An eye test from any optician only'], answer: 0 },
  { id: 'leg13', module: 'legislation', q: 'Which categories of professional driving permit (PrDP) exist?', options: ['G (goods), P (passengers) and D (dangerous goods)', 'A, B and C only', 'Light and heavy only', 'Local and national only'], answer: 0 },
  { id: 'leg14', module: 'legislation', q: 'Driving licence codes in South Africa are defined mainly by the vehicle\'s:', options: ['Gross vehicle mass (GVM)','Number of seats','Engine colour','Fuel type'], answer: 0 },
  { id: 'leg15', module: 'legislation', q: 'The operator of a public transport vehicle must ensure the driver:', options: ['Has a valid PDP and is fit for duty','Holds any valid driving licence','Has completed a basic first-aid course','Owns the vehicle'], answer: 0 },
  { id: 'leg16', module: 'legislation', q: 'Who is responsible for ensuring dangerous goods are correctly declared?', options: ['The driver only','The consignor (sender)','The SAPS','The municipality'], answer: 1 },
  { id: 'leg17', module: 'legislation', q: 'The main reason to manage a professional driver\'s working hours is to:', options: ['Prevent driver fatigue and crashes','Reduce fuel costs','Speed up deliveries','Avoid toll fees'], answer: 0 },

  // ── DANGEROUS GOODS (17) ─────────────────────────────────────────────────
  { id: 'dg01', module: 'dangerous', q: 'Which UN class covers flammable liquids?', options: ['Class 2','Class 3','Class 4','Class 5'], answer: 1 },
  { id: 'dg02', module: 'dangerous', q: 'What colour is a flammable liquid placard?', options: ['Blue','White','Red','Yellow'], answer: 2 },
  { id: 'dg03', module: 'dangerous', q: 'Explosives fall under which UN Dangerous Goods class?', options: ['Class 1','Class 2','Class 3','Class 8'], answer: 0 },
  { id: 'dg04', module: 'dangerous', q: 'When loading dangerous goods, the driver must check:', options: ['Only the delivery address','Packing, labelling and documentation','The weight of the vehicle only','That no passengers are present'], answer: 1 },
  { id: 'dg05', module: 'dangerous', q: 'The purpose of the emergency information panel (EIP) on a dangerous-goods vehicle is to:', options: ['Tell emergency responders what is carried and how to react','Advertise the transport company','Show the vehicle\'s kerb mass','Indicate the delivery route'], answer: 0 },
  { id: 'dg06', module: 'dangerous', q: 'What does a HAZCHEM code indicate?', options: ['The driver\'s hazard rating','Emergency action for first responders','The insurance group of the vehicle','The route to be followed'], answer: 1 },
  { id: 'dg07', module: 'dangerous', q: 'Class 6 dangerous goods are:', options: ['Explosives','Radioactive material','Toxic & infectious substances','Corrosives'], answer: 2 },
  { id: 'dg08', module: 'dangerous', q: 'A driver transporting dangerous goods must carry:', options: ['A fire extinguisher and emergency kit','Only a first-aid kit','A spare tyre and toolkit','A satellite tracker'], answer: 0 },
  { id: 'dg09', module: 'dangerous', q: 'When is a dangerous goods vehicle permit required in South Africa?', options: ['Only for Class 1 explosives','When carrying any listed dangerous goods','Only when crossing provincial borders','Never — just placards are needed'], answer: 1 },
  { id: 'dg10', module: 'dangerous', q: 'Which of the following is Class 2: Gases?', options: ['Petrol','Compressed oxygen','Sodium cyanide','Nitric acid'], answer: 1 },
  { id: 'dg11', module: 'dangerous', q: 'If dangerous goods are spilled on a public road, the driver must first:', options: ['Continue to destination and report later','Stop, warn oncoming traffic and contact emergency services','Move the goods to the roadside','Dilute the spill with water'], answer: 1 },
  { id: 'dg12', module: 'dangerous', q: 'Oxidising substances fall under UN Class:', options: ['4','5','6','7'], answer: 1 },
  { id: 'dg13', module: 'dangerous', q: 'A segregation table is used to determine:', options: ['The route to take','Which goods must not be loaded together','The maximum load mass','Required rest stops'], answer: 1 },
  { id: 'dg14', module: 'dangerous', q: 'Radioactive material is Class:', options: ['5','6','7','8'], answer: 2 },
  { id: 'dg15', module: 'dangerous', q: 'Which document must accompany every dangerous goods consignment?', options: ['Bill of lading only','Transport emergency card (TEC) and consignment note','Tax invoice','Route permit'], answer: 1 },
  { id: 'dg16', module: 'dangerous', q: 'When a dangerous-goods vehicle must be parked, the driver should:', options: ['Park in a safe, authorised area away from crowds and dwellings','Park as close to buildings as possible','Leave it unattended in any street overnight','Park on a pedestrian crossing for visibility'], answer: 0 },
  { id: 'dg17', module: 'dangerous', q: 'Class 9 is described as:', options: ['Explosives','Miscellaneous dangerous substances','Corrosives','Toxic substances'], answer: 1 },

  // ── ACCIDENT PROCEDURES (17) ─────────────────────────────────────────────
  { id: 'acc01', module: 'accidents', q: 'At the scene of an accident, a driver must FIRST:', options: ['Take photos for insurance','Switch off the ignition and secure the scene','Call the media','Move all vehicles off the road'], answer: 1 },
  { id: 'acc02', module: 'accidents', q: 'An accident resulting in injury must be reported to police within:', options: ['24 hours','48 hours','7 days','30 days'], answer: 0 },
  { id: 'acc03', module: 'accidents', q: 'Warning triangles should be placed at least how far from a stationary vehicle?', options: ['10 m','30 m','45 m','100 m'], answer: 2 },
  { id: 'acc04', module: 'accidents', q: 'Triage priority colour for life-threatening but treatable patients is:', options: ['Green','Yellow','Red','Black'], answer: 2 },
  { id: 'acc05', module: 'accidents', q: 'At an accident scene involving a dangerous goods vehicle, the first priority is:', options: ['Collecting all documentation','Keeping bystanders and yourself well clear and upwind of the vehicle','Calling the insurance company','Taking photos of the placard'], answer: 1 },
  { id: 'acc06', module: 'accidents', q: 'An unconscious casualty who is breathing should be placed in:', options: ['Supine (face up)','The recovery position (lateral)','A seated position','Standing, supported'], answer: 1 },
  { id: 'acc07', module: 'accidents', q: 'Failing to report an accident to the police is:', options: ['A minor traffic infringement','A criminal offence','Permitted if damage is under R1 000','Legal if all parties agree'], answer: 1 },
  { id: 'acc08', module: 'accidents', q: 'The correct ratio of chest compressions to rescue breaths in adult CPR is:', options: ['15:2','30:2','5:1','10:2'], answer: 1 },
  { id: 'acc09', module: 'accidents', q: 'A driver who causes an accident and leaves the scene commits:', options: ['A hit-and-run offence','A civil wrong only','A minor infringement','Nothing if there are no injuries'], answer: 0 },
  { id: 'acc10', module: 'accidents', q: 'When should you NOT move an accident victim?', options: ['When there is a fire risk','When the vehicle is in a dangerous position','When there is a suspected spinal injury unless danger exists','Always move the victim immediately'], answer: 2 },
  { id: 'acc11', module: 'accidents', q: 'The DR ABC mnemonic stands for:', options: ['Danger, Response, Airway, Breathing, Circulation','Drive, React, Assess, Brake, Call','Direction, Route, Ambulance, Bleeding, Crash','Detect, Report, Assist, Block, Call'], answer: 0 },
  { id: 'acc12', module: 'accidents', q: 'If you did not give your details to a traffic officer at the scene, you must report the accident at a police station within:', options: ['7 days', '24 hours', '3 years', '1 year'], answer: 1 },
  { id: 'acc13', module: 'accidents', q: 'By law, a driver who is INVOLVED in an accident must:', options: ['Stop, check whether anyone is hurt, and report the accident','Drive on if they are in a hurry','Only stop if their own vehicle is damaged','Wait for police before doing anything'], answer: 0 },
  { id: 'acc14', module: 'accidents', q: 'A defibrillator (AED) should be used when:', options: ['The patient is breathing','The patient has no pulse and is unresponsive','The patient is conscious but bleeding','Any time a patient is injured'], answer: 1 },
  { id: 'acc15', module: 'accidents', q: 'Which fire extinguisher type is suitable for an electrical vehicle fire?', options: ['Water','CO₂ or dry powder','Foam','Wet chemical'], answer: 1 },
  { id: 'acc16', module: 'accidents', q: 'When treating a severely bleeding wound you should:', options: ['Remove embedded objects','Apply direct pressure and elevate if possible','Apply a tourniquet as the first step','Rinse with water immediately'], answer: 1 },
  { id: 'acc17', module: 'accidents', q: 'Information to collect at an accident scene includes:', options: ['Vehicle registrations and driver details only','Registrations, driver details, insurer, witness names, photos and a sketch','The other driver\'s bank details','Only your own vehicle details'], answer: 1 },

  // ── VEHICLE INSPECTIONS (16) ─────────────────────────────────────────────
  { id: 'vi01', module: 'vehicle', q: 'A pre-trip inspection should be done:', options: ['Monthly','Before every trip','Only after a long trip','Whenever the vehicle feels different'], answer: 1 },
  { id: 'vi02', module: 'vehicle', q: 'The minimum legal tyre tread depth in South Africa is:', options: ['1 mm','1.6 mm','2 mm','3 mm'], answer: 0 },
  { id: 'vi03', module: 'vehicle', q: 'What should you check in the engine bay before a long trip?', options: ['Engine oil, coolant, brake fluid, power-steering fluid','Only engine oil','Only water','Fuel level only'], answer: 0 },
  { id: 'vi04', module: 'vehicle', q: 'Before moving off in a vehicle with air brakes, you must:', options: ['Wait until the system has built up enough air pressure and the low-air warning has gone off','Pump the brake pedal ten times','Rev the engine to 3000 rpm','Release the trailer brake first'], answer: 0 },
  { id: 'vi05', module: 'vehicle', q: 'Wheel nut indicators (arrows) are used to detect:', options: ['Correct torque','Loose wheel nuts','Correct alignment','Tyre pressure'], answer: 1 },
  { id: 'vi06', module: 'vehicle', q: 'A public transport or goods vehicle must pass a roadworthy test:', options: ['Once a year (annually)','Only when it is sold','Every five years','Never — once is enough'], answer: 0 },
  { id: 'vi07', module: 'vehicle', q: 'Brake fade occurs when brakes:', options: ['Are applied too gently','Overheat from prolonged use','Are applied in wet conditions','Squeak during application'], answer: 1 },
  { id: 'vi08', module: 'vehicle', q: 'The GVMR of a vehicle refers to:', options: ['Gross Vehicle Mass Rating','General Vehicle Maintenance Requirement','Government Vehicle Management Record','Grand Volume Measurement Rating'], answer: 0 },
  { id: 'vi09', module: 'vehicle', q: 'Excessive play or wear in the fifth-wheel / king-pin coupling:', options: ['Is dangerous — the trailer could detach; repair before use','Is normal and can be ignored','Only matters when fully loaded','Improves turning'], answer: 0 },
  { id: 'vi10', module: 'vehicle', q: 'A cracked windscreen in the driver\'s field of vision is:', options: ['Legal if crack is under 5 cm','Illegal and grounds to fail a roadworthy','Acceptable if the crack is horizontal','Not checked in a roadworthy'], answer: 1 },
  { id: 'vi11', module: 'vehicle', q: 'Shock absorbers should be checked by:', options: ['The bounce test (push down each corner)','Only when the vehicle vibrates badly','During annual service only','Feeling steering wheel play'], answer: 0 },
  { id: 'vi12', module: 'vehicle', q: 'What lights are mandatory on a vehicle operating at night?', options: ['Headlights only','Headlights, tail lights, brake lights, and number plate lights','Only hazard lights','Parking lights only'], answer: 1 },
  { id: 'vi13', module: 'vehicle', q: 'A vehicle\'s exhaust emitting black smoke indicates:', options: ['Burning oil','Rich fuel mixture / dirty injectors','Normal diesel operation','Low coolant'], answer: 1 },
  { id: 'vi14', module: 'vehicle', q: 'How often should commercial vehicle air-brake systems be drained of moisture?', options: ['Annually','Monthly','Daily','When the warning light appears'], answer: 2 },
  { id: 'vi15', module: 'vehicle', q: 'The purpose of a retarder on heavy vehicles is to:', options: ['Increase fuel efficiency','Slow the vehicle without using service brakes','Prevent wheel spin on wet roads','Improve steering response'], answer: 1 },
  { id: 'vi16', module: 'vehicle', q: 'A split rim wheel is considered dangerous because:', options: ['It makes the tyre change slower','It can explosively separate if incorrectly assembled','It is heavier than single-piece rims','It causes uneven tyre wear'], answer: 1 },

  // ── PASSENGER SAFETY (17) ────────────────────────────────────────────────
  { id: 'ps01', module: 'passengers', q: 'The maximum number of standing passengers in a bus is determined by:', options: ['The driver\'s preference','The operator\'s licence conditions','The municipality','The size of the bus only'], answer: 1 },
  { id: 'ps02', module: 'passengers', q: 'A PDP holder transporting children to school must ensure all children are:', options: ['Seated if possible','Secured with functional seatbelts','In the rear of the vehicle only','Accompanied by a teacher'], answer: 1 },
  { id: 'ps03', module: 'passengers', q: 'Emergency exit doors on a bus must be:', options: ['Lockable from the outside only','Operable from inside and outside','Welded shut when not in use','Opened only by the driver'], answer: 1 },
  { id: 'ps04', module: 'passengers', q: 'A bus fire extinguisher must be:', options: ['In the boot','Accessible and clearly signed near the driver','Stored under passenger seats','Only required on long-distance buses'], answer: 1 },
  { id: 'ps05', module: 'passengers', q: 'The driver\'s duty when passengers alight includes:', options: ['Stopping only at designated stops and ensuring the door is clear','Letting passengers off anywhere they request','Staying in the vehicle at all times','Allowing passengers off before traffic clears'], answer: 0 },
  { id: 'ps06', module: 'passengers', q: 'Overloading a passenger vehicle is dangerous because:', options: ['It increases fuel costs','It affects braking distance, steering and tyre integrity','The passengers may be uncomfortable','It may upset the schedule'], answer: 1 },
  { id: 'ps07', module: 'passengers', q: 'Which behaviour is specifically prohibited for a professional passenger driver?', options: ['Listening to the radio','Using a hand-held mobile phone while driving','Allowing passengers to eat','Wearing sunglasses'], answer: 1 },
  { id: 'ps08', module: 'passengers', q: 'An operator\'s licence for a minibus taxi specifies the:', options: ['Driver\'s working hours','Route, vehicle and passenger capacity','Type of fuel to be used','Radio frequency used'], answer: 1 },
  { id: 'ps09', module: 'passengers', q: 'A public passenger-carrying vehicle must be equipped with:', options: ['A first-aid kit','A fire hose','Two spare wheels','A breathalyser'], answer: 0 },
  { id: 'ps10', module: 'passengers', q: 'If a passenger falls ill during a trip, the driver should:', options: ['Complete the trip first then seek help','Stop safely, assess the patient and call for assistance if needed','Ask other passengers to assist and continue','Ignore the situation unless others complain'], answer: 1 },
  { id: 'ps11', module: 'passengers', q: 'Defensive driving with passengers means:', options: ['Driving aggressively to stay on time','Anticipating hazards and maintaining safe following distances','Speeding between stops to make up time','Only obeying traffic lights'], answer: 1 },
  { id: 'ps12', module: 'passengers', q: 'Schoolchildren may NOT be transported for reward:', options: ['In the goods compartment (load bin) of a bakkie','In a licensed minibus with seats','In a bus fitted with seatbelts','In a car with an appropriate child restraint'], answer: 0 },
  { id: 'ps13', module: 'passengers', q: 'Seatbelts in a minibus taxi:', options: ['Are optional for passengers','Must be provided and used by every occupant where fitted','Only needed for front passengers','Are not required by South African law'], answer: 1 },
  { id: 'ps14', module: 'passengers', q: 'A driver who intimidates passengers or drives recklessly can have their PDP:', options: ['Endorsed','Suspended or cancelled','Downgraded to a Code B','None of the above'], answer: 1 },
  { id: 'ps15', module: 'passengers', q: 'Which Act regulates public transport operators and their operating licences?', options: ['Consumer Protection Act', 'National Land Transport Act 5 of 2009', 'Municipal Systems Act', 'Labour Relations Act'], answer: 1 },
  { id: 'ps16', module: 'passengers', q: 'A professional driver should handle a disruptive passenger by:', options: ['Physically removing the passenger','Stopping the vehicle safely and calling for assistance','Ignoring the behaviour','Asking other passengers to intervene'], answer: 1 },
  { id: 'ps17', module: 'passengers', q: 'Passenger comfort and safety in adverse weather requires:', options: ['Increasing speed to reduce exposure time','Reducing speed, increasing following distance and ensuring wipers work','Opening all windows for visibility','Wearing sunglasses to reduce glare'], answer: 1 },

  // ── ECONOMICAL DRIVING (16) ──────────────────────────────────────────────
  { id: 'ec01', module: 'economy', q: 'Which driving technique most improves fuel economy?', options: ['Hard acceleration and early braking','Smooth, progressive acceleration and engine braking','Keeping the engine at high RPM','Using air conditioning constantly'], answer: 1 },
  { id: 'ec02', module: 'economy', q: 'Under-inflated tyres increase fuel consumption by approximately:', options: ['1–2%','5–10%','15–20%','25%'], answer: 1 },
  { id: 'ec03', module: 'economy', q: 'If you are stopped for a long time (e.g. a lengthy train crossing), to save fuel you should:', options: ['Switch off the engine rather than idle','Keep revving to stay warm','Idle in gear with the clutch down','Leave the air-con on maximum'], answer: 0 },
  { id: 'ec04', module: 'economy', q: 'Which gear selection practice saves fuel on a downhill slope?', options: ['Neutral and coast','Engine braking in the highest appropriate gear','Highest gear and full braking','Downshift to first gear'], answer: 1 },
  { id: 'ec05', module: 'economy', q: 'Aerodynamic drag on a truck is most reduced by:', options: ['Opening cab windows','Using a well-fitted cab deflector and closing unnecessary gaps','Removing the side mirrors','Reducing tyre pressure'], answer: 1 },
  { id: 'ec06', module: 'economy', q: 'A clogged, dirty air filter mainly causes:', options: ['Reduced engine power and efficiency','Better fuel economy','Louder brakes','Brighter headlights'], answer: 0 },
  { id: 'ec07', module: 'economy', q: 'Cruise control saves fuel mainly on:', options: ['Busy urban roads','Long, flat highways with consistent speed','Mountain passes','Stop-start traffic'], answer: 1 },
  { id: 'ec08', module: 'economy', q: 'Which action during loading improves fuel economy?', options: ['Distribute load evenly and do not overload','Load all weight to the rear axle','Overload to reduce number of trips','Use the heaviest trailer available'], answer: 0 },
  { id: 'ec09', module: 'economy', q: 'The "sweet spot" RPM range for fuel-efficient diesel truck driving is typically:', options: ['Below 1 000 RPM','1 200–1 800 RPM','2 500–3 500 RPM','Above 3 500 RPM'], answer: 1 },
  { id: 'ec10', module: 'economy', q: 'Route planning contributes to fuel economy by:', options: ['Choosing the fastest route regardless of distance','Avoiding traffic congestion, choosing flatter routes and combining trips','Always using national roads','Reducing payload weight'], answer: 1 },
  { id: 'ec11', module: 'economy', q: 'An engine coolant temperature that is too low indicates:', options: ['Normal engine warm-up','A stuck-open thermostat, causing poor fuel economy','Overloading','Efficient combustion'], answer: 1 },
  { id: 'ec12', module: 'economy', q: 'Tachograph data is used to:', options: ['Monitor driving behaviour and hours of service','Control the vehicle remotely','Set speed limiters only','Calculate insurance premiums'], answer: 0 },
  { id: 'ec13', module: 'economy', q: 'Engine oil viscosity that is too thick causes:', options: ['Better lubrication','Increased engine drag and higher fuel use','Cooler engine temperatures','No effect on fuel consumption'], answer: 1 },
  { id: 'ec14', module: 'economy', q: 'Which of the following is a benefit of eco-driving training for a fleet?', options: ['Increased driver wages','Reduced fuel costs, fewer accidents and lower maintenance','Higher vehicle depreciation','None — driver training has no effect on fuel'], answer: 1 },
  { id: 'ec15', module: 'economy', q: 'Air resistance increases with speed at a rate proportional to:', options: ['Speed (linear)','Speed squared','Speed cubed','The square root of speed'], answer: 1 },
  { id: 'ec16', module: 'economy', q: 'Preventive maintenance reduces fuel consumption by ensuring:', options: ['Only oil changes are kept up','All systems operate at peak efficiency','The vehicle looks good','Emissions stay below visible threshold only'], answer: 1 },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
const HOURS_KEY  = 'k53_pdp_hours';
const PROG_KEY   = 'k53_pdp_progress';

function getHours() {
  try { return parseFloat(localStorage.getItem(HOURS_KEY) || '0'); } catch { return 0; }
}
function addHours(h) {
  try { localStorage.setItem(HOURS_KEY, (getHours() + h).toFixed(2)); } catch {}
}
function getProgress() {
  try { return JSON.parse(localStorage.getItem(PROG_KEY) || '{}'); } catch { return {}; }
}
function saveProgress(p) {
  try { localStorage.setItem(PROG_KEY, JSON.stringify(p)); } catch {}
}
function moduleQuestions(moduleId) {
  return QUESTIONS.filter(q => q.module === moduleId);
}
function getModuleScore(progress, moduleId) {
  const qs = moduleQuestions(moduleId);
  const correct = qs.filter(q => progress[q.id] === true).length;
  return { correct, total: qs.length };
}
function allModulesComplete(progress) {
  return MODULES.every(m => {
    const { correct, total } = getModuleScore(progress, m.id);
    return correct / total >= 0.8;
  });
}


// ── Component ─────────────────────────────────────────────────────────────────
export default function PDPPrep({ onBack, onPass }) {
  const [screen, setScreen]         = useState('dashboard'); // dashboard | module | result
  const [activeModule, setActiveModule] = useState(null);
  const [questions, setQuestions]   = useState([]);
  const [qIndex, setQIndex]         = useState(0);
  const [selected, setSelected]     = useState(null);
  const [confirmed, setConfirmed]   = useState(false);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [progress, setProgress]     = useState(getProgress);
  const [hours, setHours]           = useState(getHours);
  const [sessionStart, setSessionStart] = useState(null);
  // Track study time
  useEffect(() => {
    if (screen === 'module') setSessionStart(Date.now());
    else if (sessionStart && screen !== 'module') {
      const elapsed = (Date.now() - sessionStart) / 3600000;
      addHours(elapsed);
      setHours(getHours());
      setSessionStart(null);
    }
  }, [screen]);

  // Award PDP Ready badge when all modules pass
  useEffect(() => {
    if (allModulesComplete(progress)) {
      awardBadge('pdp_ready');
    }
  }, [progress]);

  const startModule = useCallback((moduleId) => {
    const qs = moduleQuestions(moduleId);
    const shuffled = prepareAll(shuffleCopy(qs));
    setActiveModule(moduleId);
    setQuestions(shuffled);
    setQIndex(0);
    setSelected(null);
    setConfirmed(false);
    setSessionCorrect(0);
    setScreen('module');
  }, []);

  const handleSelect = (idx) => {
    if (confirmed) return;
    setSelected(idx);
  };

  const handleConfirm = () => {
    if (selected === null) return;
    setConfirmed(true);
    const q = questions[qIndex];
    const isCorrect = selected === q.answer;
    recordResult(isCorrect, 'pdp');
    recordAnswer(q.id, isCorrect);
    recordGameAnswer('pdp', q.id, isCorrect);
    if (isCorrect) {
      setSessionCorrect(c => c + 1);
      const newProg = { ...progress, [q.id]: true };
      setProgress(newProg);
      saveProgress(newProg);
    }
  };

  const handleNext = () => {
    if (qIndex + 1 < questions.length) {
      setQIndex(i => i + 1);
      setSelected(null);
      setConfirmed(false);
    } else {
      setScreen('result');
    }
  };

  const mod = MODULES.find(m => m.id === activeModule);
  const currentQ = questions[qIndex];

  // ── Dashboard ──────────────────────────────────────────────────────────────
  if (screen === 'dashboard') {
    const totalQ = QUESTIONS.length;
    const totalCorrect = QUESTIONS.filter(q => progress[q.id]).length;
    const pct = Math.round((totalCorrect / totalQ) * 100);

    return (
      <div style={{ minHeight: '100vh', background: T.surface, color: T.text, fontFamily: T.font, padding: '0 0 80px' }}>
        {/* Header */}
        <div style={{ background: '#007A4D', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={onBack} aria-label="Back" style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer' }}>←</button>
          <div>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 18 }}>PDP Prep Programme</div>
            <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13 }}>Professional Driving Permit</div>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
            <div style={{ color: '#FFB612', fontWeight: 700, fontSize: 22 }}>{hours.toFixed(1)}h</div>
            <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>studied</div>
          </div>
        </div>

        <div style={{ padding: '20px 20px 0' }}>
          {/* Overall progress */}
          <div style={{ background: T.surfaceAlt, borderRadius: 12, padding: 16, marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontWeight: 600 }}>Overall Progress</span>
              <span style={{ color: T.gold, fontWeight: 700 }}>{totalCorrect}/{totalQ} ({pct}%)</span>
            </div>
            <div style={{ background: T.border, borderRadius: 99, height: 10 }}>
              <div style={{ background: '#007A4D', borderRadius: 99, height: 10, width: `${pct}%`, transition: 'width 0.5s' }} />
            </div>
          </div>

          {/* PDP Ready badge */}
          {allModulesComplete(progress) && (
            <div style={{ background: 'linear-gradient(135deg,#1a0d40,#2d1a6e)', border: '1px solid #6c47ff55', borderRadius: 12, padding: 16, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 36 }}>🎓</span>
              <div>
                <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>PDP Ready!</div>
                <div style={{ color: 'rgba(200,180,255,0.8)', fontSize: 12, marginTop: 2 }}>Badge earned — visible in your Badges collection</div>
              </div>
            </div>
          )}

          {/* Module cards */}
          <div style={{ fontWeight: 600, fontSize: 14, color: T.dim, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Modules</div>
          {MODULES.map(m => {
            const { correct, total } = getModuleScore(progress, m.id);
            const mpct = Math.round((correct / total) * 100);
            const passed = mpct >= 80;
            return (
              <div key={m.id} onClick={() => startModule(m.id)}
                style={{ background: T.surfaceAlt, border: `1px solid ${passed ? '#007A4D' : T.border}`, borderRadius: 12, padding: '14px 16px', marginBottom: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, transition: 'opacity 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.opacity = 0.85}
                onMouseLeave={e => e.currentTarget.style.opacity = 1}
              >
                <span style={{ fontSize: 28 }}>{m.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 15 }}>{m.label}</div>
                  <div style={{ background: T.border, borderRadius: 99, height: 6 }}>
                    <div style={{ background: passed ? '#007A4D' : '#FFB612', borderRadius: 99, height: 6, width: `${mpct}%`, transition: 'width 0.5s' }} />
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontWeight: 700, color: passed ? '#007A4D' : T.text }}>{correct}/{total}</div>
                  <div style={{ fontSize: 11, color: passed ? '#007A4D' : T.dim }}>{passed ? '✓ Passed' : `${mpct}%`}</div>
                </div>
              </div>
            );
          })}

          <div style={{ marginTop: 8, padding: '12px 16px', background: T.surfaceAlt, borderRadius: 10, fontSize: 13, color: T.dim, textAlign: 'center' }}>
            Pass all modules at ≥80% to earn the 🎓 PDP Ready badge
          </div>
        </div>
      </div>
    );
  }

  // ── Result screen ──────────────────────────────────────────────────────────
  if (screen === 'result') {
    const total = questions.length;
    const pct = Math.round((sessionCorrect / total) * 100);
    const passed = pct >= 80;
    if (passed) onPass?.();
    return (
      <div style={{ minHeight: '100vh', background: T.surface, color: T.text, fontFamily: T.font, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ fontSize: 64, marginBottom: 12 }}>{passed ? '🎉' : '📚'}</div>
        <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 4 }}>{passed ? 'Module Passed!' : 'Keep Practising'}</div>
        <div style={{ fontSize: 18, color: passed ? '#007A4D' : '#DE3831', fontWeight: 600, marginBottom: 24 }}>
          {sessionCorrect}/{total} correct ({pct}%)
        </div>
        <div style={{ color: T.dim, fontSize: 14, marginBottom: 32, textAlign: 'center' }}>
          {passed ? 'Great work! This module is marked complete.' : 'You need 80% to pass. Review the questions and try again.'}
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button onClick={() => startModule(activeModule)} style={{ background: '#007A4D', color: '#fff', border: 'none', borderRadius: 10, padding: '12px 24px', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
            Retry Module
          </button>
          <button onClick={() => setScreen('dashboard')} style={{ background: T.surfaceAlt, color: T.text, border: `1px solid ${T.border}`, borderRadius: 10, padding: '12px 24px', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
            Back to Modules
          </button>
        </div>
      </div>
    );
  }

  // ── Module quiz ────────────────────────────────────────────────────────────
  const isCorrect = confirmed && selected === currentQ?.answer;
  const isWrong   = confirmed && selected !== currentQ?.answer;

  return (
    <div style={{ minHeight: '100vh', background: T.surface, color: T.text, fontFamily: T.font }}>
      {/* Header */}
      <div style={{ background: '#1a1a2e', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => setScreen('dashboard')} aria-label="Back" style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer' }}>←</button>
        <div style={{ flex: 1 }}>
          <div style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>{mod?.icon} {mod?.label}</div>
          <div style={{ color: '#FFB612', fontSize: 12 }}>Question {qIndex + 1} of {questions.length}</div>
        </div>
        <div style={{ background: T.border, borderRadius: 99, height: 6, width: 80 }}>
          <div style={{ background: '#FFB612', borderRadius: 99, height: 6, width: `${((qIndex + 1) / questions.length) * 100}%` }} />
        </div>
      </div>

      <div style={{ padding: 20 }}>
        <div style={{ background: "rgba(255,182,18,0.07)", border: "1px solid rgba(255,182,18,0.22)", borderRadius: 14, padding: 20, marginBottom: 20, fontSize: 17, lineHeight: 1.55, fontWeight: 500, color: "#F0E8C8" }}>
          {currentQ?.q}
        </div>

        {currentQ?.options.map((opt, idx) => {
          let bg = T.surfaceAlt;
          let border = T.border;
          let color = T.text;
          if (selected === idx && !confirmed) { bg = '#1a1a2e'; border = '#FFB612'; color = '#FFB612'; }
          if (confirmed && idx === currentQ.answer) { bg = '#003d22'; border = '#007A4D'; color = '#4ade80'; }
          if (confirmed && selected === idx && idx !== currentQ.answer) { bg = '#3d0000'; border = '#DE3831'; color = '#f87171'; }

          return (
            <button key={idx} onClick={() => handleSelect(idx)}
              style={{ display: 'block', width: '100%', textAlign: 'left', background: bg, border: `2px solid ${border}`, borderRadius: 12, padding: '14px 16px', marginBottom: 10, cursor: confirmed ? 'default' : 'pointer', color, fontSize: 15, lineHeight: 1.4, transition: 'all 0.15s' }}>
              <span style={{ fontWeight: 700, marginRight: 8 }}>{String.fromCharCode(65 + idx)}.</span>{opt}
            </button>
          );
        })}

        {!confirmed ? (
          <button onClick={handleConfirm} disabled={selected === null}
            style={{ width: '100%', background: selected === null ? T.border : '#FFB612', color: '#1a1a2e', border: 'none', borderRadius: 12, padding: '16px', fontWeight: 700, fontSize: 16, cursor: selected === null ? 'not-allowed' : 'pointer', marginTop: 8 }}>
            Confirm Answer
          </button>
        ) : (
          <div>
            <div style={{ background: isCorrect ? '#003d22' : '#3d0000', borderRadius: 12, padding: 14, marginBottom: 12, color: isCorrect ? '#4ade80' : '#f87171', fontWeight: 600, fontSize: 15 }}>
              {isCorrect ? '✅ Correct!' : `❌ Incorrect. The answer is: ${currentQ.options[currentQ.answer]}`}
            </div>
            <button onClick={handleNext}
              style={{ width: '100%', background: '#007A4D', color: '#fff', border: 'none', borderRadius: 12, padding: '16px', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
              {qIndex + 1 < questions.length ? 'Next Question →' : 'See Results'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
