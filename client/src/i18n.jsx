import { createContext, useContext, useState, useEffect } from 'react';
import Q from '../../shared/questions.json';

export const questions = Q;

const S = {
  hospital: { en: 'Rama Reddy Clinics', te: 'రామ రెడ్డి క్లినిక్స్' },
  appName: { en: 'Digital Vanderbilt Assessment System', te: 'డిజిటల్ వాండర్బిల్ట్ అసెస్‌మెంట్ సిస్టమ్' },
  formName: { en: 'NICHQ Vanderbilt Assessment Scale - TEACHER Informant', te: 'NICHQ వాండర్బిల్ట్ అసెస్‌మెంట్ స్కేల్ - ఉపాధ్యాయ సమాచారకర్త' },
  signIn: { en: 'Sign in', te: 'సైన్ ఇన్' }, signOut: { en: 'Sign out', te: 'సైన్ అవుట్' },
  email: { en: 'Email', te: 'ఇమెయిల్' }, password: { en: 'Password', te: 'పాస్‌వర్డ్' },
  staffOnly: { en: 'Authorised clinic staff only', te: 'అధీకృత క్లినిక్ సిబ్బందికి మాత్రమే' },
  dashboard: { en: 'Assessment history', te: 'అసెస్‌మెంట్ చరిత్ర' }, newAssessment: { en: 'New assessment', te: 'కొత్త అసెస్‌మెంట్' },
  users: { en: 'Users', te: 'వినియోగదారులు' },
  search: { en: 'Search by child name or record ID', te: 'పిల్ల పేరు లేదా రికార్డ్ ID తో వెతకండి' },
  from: { en: 'From', te: 'నుండి' }, to: { en: 'To', te: 'వరకు' },
  noRecords: { en: 'No assessments found.', te: 'అసెస్‌మెంట్లు కనబడలేదు.' },
  recordId: { en: 'Record ID', te: 'రికార్డ్ ID' }, child: { en: 'Child', te: 'పిల్లవాడు' }, grade: { en: 'Grade', te: 'తరగతి' },
  date: { en: 'Date', te: 'తేదీ' }, view: { en: 'View', te: 'చూడండి' }, prev: { en: 'Previous', te: 'వెనుకకు' }, next: { en: 'Next', te: 'తదుపరి' },
  back: { en: 'Back', te: 'వెనుకకు' }, submit: { en: 'Submit assessment', te: 'అసెస్‌మెంట్ సమర్పించండి' },
  step: { en: 'Step', te: 'దశ' }, of: { en: 'of', te: 'లో' },
  stepInfo: { en: 'Student & teacher information', te: 'విద్యార్థి & ఉపాధ్యాయ సమాచారం' },
  stepReview: { en: 'Review & submit', te: 'సమీక్ష & సమర్పణ' },
  childName: { en: "Child's Name", te: 'పిల్ల పేరు' }, gradeLevel: { en: 'Grade Level', te: 'తరగతి స్థాయి' },
  dob: { en: 'Date of birth (optional)', te: 'పుట్టిన తేదీ (ఐచ్ఛికం)' }, gender: { en: 'Gender (optional)', te: 'లింగం (ఐచ్ఛికం)' },
  male: { en: 'Male', te: 'పురుషుడు' }, female: { en: 'Female', te: 'స్త్రీ' }, other: { en: 'Other', te: 'ఇతర' },
  school: { en: 'School (optional)', te: 'పాఠశాల (ఐచ్ఛికం)' },
  teacherName: { en: "Teacher's Name", te: 'ఉపాధ్యాయుని పేరు' }, classPeriod: { en: 'Class Name/Period', te: 'తరగతి పేరు/పీరియడ్' },
  classTime: { en: 'Class Time', te: 'తరగతి సమయం' }, contact: { en: 'Teacher contact (optional)', te: 'ఉపాధ్యాయ సంప్రదింపు (ఐచ్ఛికం)' },
  todaysDate: { en: "Today's Date", te: 'ఈ రోజు తేదీ' },
  obsPeriod: { en: 'Time you have been able to evaluate the behaviors', te: 'ప్రవర్తనలను మీరు గమనించగలిగిన కాలం' },
  weeks: { en: 'weeks', te: 'వారాలు' }, months: { en: 'months', te: 'నెలలు' },
  comments: { en: 'Comments', te: 'వ్యాఖ్యలు' },
  required: { en: 'This field is required', te: 'ఈ ఫీల్డ్ తప్పనిసరి' },
  answerAll: { en: 'Please answer every question on this page.', te: 'దయచేసి ఈ పేజీలోని అన్ని ప్రశ్నలకు సమాధానం ఇవ్వండి.' },
  unanswered: { en: 'Unanswered', te: 'సమాధానం లేదు' },
  disclaimer: { en: 'These scores summarise rating-scale responses only. They are not a diagnosis. Interpretation must be made by a qualified clinician.', te: 'ఈ స్కోర్లు రేటింగ్-స్కేల్ సమాధానాల సారాంశం మాత్రమే. ఇవి రోగనిర్ధారణ కాదు. వ్యాఖ్యానం అర్హత కలిగిన వైద్యుడే చేయాలి.' },
  officeUse: { en: 'For Office Use Only', te: 'కార్యాలయ ఉపయోగం కోసం మాత్రమే' },
  downloadPdf: { en: 'Download PDF', te: 'PDF డౌన్‌లోడ్' },
  clinicianNotes: { en: 'Clinician notes', te: 'వైద్యుని గమనికలు' }, saveNotes: { en: 'Save notes', te: 'గమనికలు సేవ్ చేయండి' },
  delete: { en: 'Delete record', te: 'రికార్డ్ తొలగించండి' }, confirmDelete: { en: 'Permanently delete this record?', te: 'ఈ రికార్డ్‌ను శాశ్వతంగా తొలగించాలా?' },
  saved: { en: 'Saved', te: 'సేవ్ అయింది' }, loading: { en: 'Loading...', te: 'లోడ్ అవుతోంది...' },
  name: { en: 'Name', te: 'పేరు' }, role: { en: 'Role', te: 'పాత్ర' }, active: { en: 'Active', te: 'క్రియాశీలం' },
  addUser: { en: 'Add user', te: 'వినియోగదారుని చేర్చండి' }, deactivate: { en: 'Deactivate', te: 'నిలిపివేయండి' }, activate: { en: 'Activate', te: 'ప్రారంభించండి' },
  pwHint: { en: 'Min 10 characters with upper, lower, digit and symbol', te: 'కనీసం 10 అక్షరాలు: పెద్ద, చిన్న అక్షరం, అంకె, చిహ్నం' },
  submittedOk: { en: 'Assessment saved. Record ID:', te: 'అసెస్‌మెంట్ సేవ్ అయింది. రికార్డ్ ID:' },
  enSecondary: { en: 'Original English wording', te: 'అసలు ఆంగ్ల పాఠం' },
  translationNote: { en: 'Telugu text is a translation; the English wording is the original form wording.', te: 'తెలుగు పాఠం అనువాదం; ఆంగ్ల పాఠమే అసలు ఫారం పాఠం.' },
};

const Ctx = createContext(null);
export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => { try { return localStorage.getItem('lang') || 'en'; } catch { return 'en'; } });
  useEffect(() => { try { localStorage.setItem('lang', lang); } catch { /* ignore */ } document.documentElement.lang = lang; }, [lang]);
  const t = (k) => S[k]?.[lang] ?? S[k]?.en ?? k;
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
