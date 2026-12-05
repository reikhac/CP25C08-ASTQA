/** CP25C08 Phase 3 backend — Google Apps Script
 * Run setupCP25C08() once, then set FACULTY_PIN in Project Settings > Script properties.
 * Deploy as Web app: Execute as Me; access Anyone.
 */
const CFG = { spreadsheetProperty: 'CP25C08_SPREADSHEET_ID', pinProperty: 'FACULTY_PIN' };
function setupCP25C08() {
  const ss = SpreadsheetApp.create('CP25C08 Advanced Software Testing and Quality Assurance - Student Records');
  const students = ss.getSheets()[0]; students.setName('Students');
  students.appendRow(['Register Number','Student Name','Class / Section','Created At']);
  const submissions = ss.insertSheet('Submissions');
  submissions.appendRow(['Submission ID','Submitted At','Register Number','Student Name','Class / Section','Test Case Design /25','Decision Table /25','State Transition /25','Defect Reporting & Execution /25','Total /100','Percentage','Performance Band','Activities Completed /4','Faculty Feedback','Student Reflection']);
  PropertiesService.getScriptProperties().setProperty(CFG.spreadsheetProperty, ss.getId());
  Logger.log('Spreadsheet created: ' + ss.getUrl());
  return ss.getUrl();
}
function doGet() {
  return HtmlService.createHtmlOutput('CP25C08 Phase 3 endpoint is active. Submit records through the course website.');
}
function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = String(p.action || '');
    let result;
    if (action === 'submit') result = saveSubmission_(p);
    else if (action === 'records') result = getRecords_(p);
    else result = { ok:false, message:'Unknown action.' };
    return bridge_(result, p.requestId || '');
  } catch (err) {
    return bridge_({ok:false,message:String(err.message || err)}, (e && e.parameter && e.parameter.requestId) || '');
  }
}
function saveSubmission_(p) {
  const reg = clean_(p.registerNumber, 40), name = clean_(p.studentName, 100), section = clean_(p.studentClass, 60);
  if (!reg || !name || !section) return {ok:false,message:'Register number, student name and class/section are required.'};
  const marks = ['design','decision','state','quality'].map(k => Number(p[k]));
  if (marks.some(n => !Number.isInteger(n) || n < 0 || n > 25)) return {ok:false,message:'Invalid activity marks. Each score must be from 0 to 25.'};
  if (String(p.checked) !== '4') return {ok:false,message:'Complete all four activity checks before submission.'};
  const ss = db_(), sh = ss.getSheetByName('Submissions'), students = ss.getSheetByName('Students');
  const band = marks.reduce((a,b)=>a+b,0), total = band;
  const existing = students.getDataRange().getValues();
  const row = existing.findIndex((r,i)=>i>0 && String(r[0]).toLowerCase()===reg.toLowerCase());
  if (row < 0) students.appendRow([reg,name,section,new Date()]);
  else students.getRange(row+1,2,1,2).setValues([[name,section]]);
  const submissionId = Utilities.getUuid();
  const pct = total;
  const performance = total>=90?'Excellent':total>=75?'Very Good':total>=60?'Good':total>=50?'Satisfactory':'Needs Improvement';
  sh.appendRow([submissionId,new Date(),reg,name,section,marks[0],marks[1],marks[2],marks[3],total,pct,performance,4,clean_(p.facultyFeedback,1000),clean_(p.studentReflection,600)]);
  return {ok:true,message:'Assessment submitted successfully.',submissionId,total,percentage:pct,performance};
}
function getRecords_(p) {
  const pin = PropertiesService.getScriptProperties().getProperty(CFG.pinProperty);
  if (!pin || String(p.pin || '') !== pin) return {ok:false,message:'Faculty PIN is incorrect or has not been configured.'};
  const values = db_().getSheetByName('Submissions').getDataRange().getValues();
  const headers = values.shift();
  const rows = values.map(r => Object.fromEntries(headers.map((h,i)=>[h, r[i] instanceof Date ? r[i].toISOString() : r[i]])));
  return {ok:true,records:rows};
}
function db_() {
  const id = PropertiesService.getScriptProperties().getProperty(CFG.spreadsheetProperty);
  if (!id) throw new Error('Run setupCP25C08() first.');
  return SpreadsheetApp.openById(id);
}
function clean_(v,max) { return String(v || '').trim().replace(/[<>]/g,'').slice(0,max); }
function bridge_(data, requestId) {
  const payload = JSON.stringify({requestId,data}).replace(/</g,'\\u003c');
  return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><script>parent.postMessage('+payload+', "*");</script>');
}
