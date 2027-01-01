/** CP25C08 Phase 3 + Class Agent backend.
 * Existing assessment tabs are preserved. Run setupCP25C08() again to add missing Class Agent tabs.
 * Script properties: CP25C08_SPREADSHEET_ID, FACULTY_PIN, optional GEMINI_API_KEY.
 */
const CFG = { spreadsheetProperty:'CP25C08_SPREADSHEET_ID', pinProperty:'FACULTY_PIN', folderProperty:'CP25C08_ASSIGNMENT_FOLDER_ID', geminiProperty:'GEMINI_API_KEY' };
function setupCP25C08() {
  const props=PropertiesService.getScriptProperties();
  let id=props.getProperty(CFG.spreadsheetProperty), ss=id?SpreadsheetApp.openById(id):SpreadsheetApp.create('CP25C08 Advanced Software Testing and Quality Assurance - Student Records');
  ensureSheet_(ss,'Students',['Register Number','Student Name','Class / Section','Created At']);
  ensureSheet_(ss,'Submissions',['Submission ID','Submitted At','Register Number','Student Name','Class / Section','Test Case Design /25','Decision Table /25','State Transition /25','Defect Reporting & Execution /25','Total /100','Percentage','Performance Band','Activities Completed /4','Faculty Feedback','Student Reflection']);
  ensureSheet_(ss,'Assignments',['Assignment ID','Created At','Title','Unit','Description','Due Date','Maximum Marks','Rubric','Published']);
  ensureSheet_(ss,'Assignment Submissions',['Submission ID','Submitted At','Assignment ID','Assignment Title','Register Number','Student Name','File Name','Mime Type','Drive File ID','File URL','Receipt Code','Status','Marks','Faculty Feedback','Released At']);
  ensureSheet_(ss,'Quiz Attempts',['Attempt ID','Submitted At','Register Number','Student Name','Class / Section','Unit ID','Unit Title','Score','Badge','Total Questions','Correct Answers','Accuracy %']);
  ensureSheet_(ss,'Quiz Responses',['Attempt ID','Submitted At','Register Number','Student Name','Class / Section','Unit ID','Question ID','Question','Selected Answer','Correct Answer','Correct?','CO','Bloom Level','Difficulty']);
  ensureSheet_(ss,'Unit-wise Analysis',['Unit','Unit Title','Attempts','Unique Students','Average Score','Average Accuracy %','Correct Responses','Total Responses']);
  ensureSheet_(ss,'CO-wise Attainment',['Course Outcome','Correct Responses','Total Responses','Attainment %']);
  ensureSheet_(ss,'Question Analysis',['Unit','Question ID','Question','CO','Total Responses','Incorrect Responses','Incorrect %','Students Affected']);
  if(!props.getProperty(CFG.folderProperty)){const folder=DriveApp.createFolder('CP25C08 Class Agent Submissions');props.setProperty(CFG.folderProperty,folder.getId());}
  Logger.log('Spreadsheet: '+ss.getUrl()); Logger.log('Assignment folder created/configured.'); return ss.getUrl();
}
function ensureSheet_(ss,name,headers){let sh=ss.getSheetByName(name);if(!sh)sh=ss.insertSheet(name);if(sh.getLastRow()===0)sh.appendRow(headers);return sh;}
function doGet(e){
 const p=(e&&e.parameter)||{},action=String(p.action||''),callback=String(p.callback||'');
 let result;
 try{
  if(action==='apiResult'){
   const id=String(p.id||'');
   if(!/^[A-Za-z0-9_-]{8,100}$/.test(id))throw new Error('Invalid request ID.');
   const stored=CacheService.getScriptCache().get('cp25c08_result_'+id);
   result=stored?JSON.parse(stored):{ok:false,pending:true};
  }else if(action==='assignments'){
   result=listAssignments_();
  }else{
   result={ok:true,service:'CP25C08 Class Agent'};
  }
 }catch(err){result={ok:false,message:String(err.message||err)};}
 const body=JSON.stringify(result).replace(/</g,'\\u003c');
 if(callback&&/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)){
  return ContentService.createTextOutput(callback+'('+body+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
 }
 return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e){
 // Apps Script editor runs doPost without a web-request event. Return a clear
 // diagnostic instead of continuing into the iframe bridge.
 if(!e){
  return ContentService.createTextOutput(JSON.stringify({ok:false,message:'doPost is a web-app handler. Test it from the Class Agent website; do not run it manually from the editor.'})).setMimeType(ContentService.MimeType.JSON);
 }
 const started=Date.now();
 let requestId='',result,action='';
 try{
  // Accept the Apps Script form parameter and common POST-body encodings.
  // Some web-app POST routes expose the body in postData even when e.parameter is empty.
  let raw=e&&e.parameter&&e.parameter.payload;
  const postData=e&&e.postData;
  if(!raw&&postData&&typeof postData.contents==='string'){
   const body=postData.contents;
   const contentType=String(postData.type||'').toLowerCase();
   if(contentType.indexOf('application/json')>=0){
    raw=body;
   }else{
    const match=body.match(/(?:^|&)payload=([^&]*)/);
    if(match){
     try{raw=decodeURIComponent(match[1].replace(/\\+/g,' '));}
     catch(decodeErr){raw=match[1];}
    }else if(body.trim().charAt(0)==='{'){
     raw=body;
    }
   }
  }
  if(!raw){
   Logger.log('[CP25C08_DIAG] Missing payload; parameterKeys='+Object.keys((e&&e.parameter)||{}).join(',')+' postDataType='+String(postData&&postData.type||'')+' postDataLength='+String(postData&&postData.contents?postData.contents.length:0));
   throw new Error('Missing request payload. The website POST body did not contain a payload field.');
  }
  const p=typeof raw==='string'?JSON.parse(raw):raw;
  requestId=String(p.requestId||'');
  if(!/^[A-Za-z0-9_-]{8,100}$/.test(requestId))throw new Error('Missing or invalid request ID.');
  action=String(p.action||'');
  Logger.log('[CP25C08_DIAG] doPost received action='+action+' requestId='+requestId+' payloadLength='+raw.length);
  switch(action){
   case 'submit':result=saveSubmission_(p);break;
   case 'submitQuizAttempt':result=saveQuizAttempt_(p);break;
   case 'records':result=getRecords_(p);break;
   case 'reportData':result=getReportData_(p);break;
   case 'facultyCheck':requireFaculty_(p.pin);result={ok:true,message:'Faculty access verified.'};break;
   case 'assignments':result=listAssignments_();break;
   case 'createAssignment':result=createAssignment_(p);break;
   case 'deleteAssignment':result=deleteAssignment_(p);break;
   case 'submitAssignment':result=submitAssignment_(p);break;
   case 'facultySubmissions':result=facultySubmissions_(p);break;
   case 'generateAssignmentFeedback':result=generateAssignmentFeedback_(p);break;
   case 'releaseResult':result=releaseResult_(p);break;
   case 'releasedResult':result=releasedResult_(p);break;
   case 'ask':
    Logger.log('[CP25C08_DIAG] ask route entered requestId='+requestId);
    result=askClassQuestion_(p,requestId);
    Logger.log('[CP25C08_DIAG] ask route returned ok='+Boolean(result&&result.ok)+' requestId='+requestId);
    break;
   default:result={ok:false,message:'Unknown action.'};
  }
 }catch(err){
  Logger.log('[CP25C08_DIAG] doPost ERROR action='+action+' requestId='+requestId+' elapsedMs='+(Date.now()-started)+' error='+String(err&&err.stack||err));
  result={ok:false,message:String(err.message||err)};
 }
 Logger.log('[CP25C08_DIAG] doPost completed action='+action+' requestId='+requestId+' elapsedMs='+(Date.now()-started)+' resultOk='+Boolean(result&&result.ok));
 if(requestId){
  try{CacheService.getScriptCache().put('cp25c08_result_'+requestId,JSON.stringify(result),21600);}
  catch(cacheErr){result={ok:false,message:'Could not store the request result: '+String(cacheErr.message||cacheErr)};}
 }
 return bridge_(result,requestId);
}
function saveSubmission_(p){
 const reg=clean_(p.registerNumber,40),name=clean_(p.studentName,100),section=clean_(p.studentClass,60);
 if(!reg||!name||!section)return{ok:false,message:'Register number, student name and class/section are required.'};
 const marks=['design','decision','state','quality'].map(k=>Number(p[k]));
 if(marks.some(n=>!Number.isInteger(n)||n<0||n>25)||String(p.checked)!=='4')return{ok:false,message:'Invalid marks or incomplete activity checks.'};
 const ss=db_(),sh=ss.getSheetByName('Submissions'),students=ss.getSheetByName('Students');if(!sh||!students)throw new Error('Assessment sheets missing. Run setupCP25C08().');
 const existing=students.getDataRange().getValues(),row=existing.findIndex((r,i)=>i>0&&String(r[0]).toLowerCase()===reg.toLowerCase());
 if(row<0)students.appendRow([reg,name,section,new Date()]);else students.getRange(row+1,2,1,2).setValues([[name,section]]);
 const total=marks.reduce((a,b)=>a+b,0),band=band_(total),id=Utilities.getUuid();
 sh.appendRow([id,new Date(),reg,name,section,...marks,total,total,band,4,clean_(p.facultyFeedback,1000),clean_(p.studentReflection,600)]);
 return{ok:true,message:'Assessment submitted successfully.',submissionId:id,total,percentage:total,performance:band};
}
function getRecords_(p){requireFaculty_(p.pin);const sh=db_().getSheetByName('Submissions');if(!sh)return{ok:true,records:[]};return{ok:true,records:rowsAsObjects_(sh)};}
function listAssignments_(){const sh=db_().getSheetByName('Assignments');if(!sh)return{ok:true,assignments:[]};const rows=rowsAsObjects_(sh).filter(r=>String(r.Published).trim().toUpperCase()==='TRUE');return{ok:true,assignments:rows};}
function createAssignment_(p){
 requireFaculty_(p.pin);const title=clean_(p.title,160),unit=clean_(p.unit,30),desc=clean_(p.description,3000),due=clean_(p.dueDate,30),rubric=clean_(p.rubric,2000),max=Number(p.maxMarks);
 if(!title||!desc||!due||!Number.isInteger(max)||max<1||max>100)return{ok:false,message:'Enter a title, description, due date and maximum marks from 1 to 100.'};
 const sh=db_().getSheetByName('Assignments');if(!sh)throw new Error('Assignment sheet missing. Run setupCP25C08().');
 const id='ASTQA-'+Utilities.getUuid().slice(0,8).toUpperCase();sh.appendRow([id,new Date(),title,unit,desc,due,max,rubric,true]);return{ok:true,message:'Assignment published.',assignmentId:id};
}
function deleteAssignment_(p){
 requireFaculty_(p.pin);
 const id=clean_(p.assignmentId,100);
 if(!id)return{ok:false,message:'Select a valid assignment to delete.'};
 const ss=db_(),assignments=ss.getSheetByName('Assignments'),submissions=ss.getSheetByName('Assignment Submissions');
 if(!assignments||assignments.getLastRow()<2)return{ok:false,message:'Assignment not found.'};
 const values=assignments.getDataRange().getValues(),headers=values[0].map(String),idCol=headers.indexOf('Assignment ID');
 if(idCol<0)throw new Error('The Assignments sheet is missing the Assignment ID column.');
 const rowIndex=values.findIndex((r,i)=>i>0&&String(r[idCol])===id);
 if(rowIndex<1)return{ok:false,message:'Assignment not found. Refresh the published assignment list.'};
 // Keep assignment history intact if students have already submitted work.
 if(submissions&&submissions.getLastRow()>1){
  const sv=submissions.getDataRange().getValues(),sh=sv[0].map(String),subIdCol=sh.indexOf('Assignment ID');
  if(subIdCol>=0&&sv.slice(1).some(r=>String(r[subIdCol])===id)){
   return{ok:false,message:'This assignment already has student submissions. It cannot be deleted because that would orphan submission records. Please retain it for assessment and result history.'};
  }
 }
 assignments.deleteRow(rowIndex+1);
 return{ok:true,message:'Assignment deleted successfully.'};
}
function submitAssignment_(p){
 const id=clean_(p.assignmentId,100),reg=clean_(p.registerNumber,40),name=clean_(p.studentName,100),fileName=clean_(p.fileName,180),mime=clean_(p.mimeType,100),b64=String(p.fileData||'');
 if(!id||!reg||!name||!fileName||!b64)return{ok:false,message:'Complete the student details, select an assignment and attach a file.'};
 const ss=db_(),assignment=ss.getSheetByName('Assignments');
 if(!assignment||assignment.getLastRow()<2)return{ok:false,message:'No assignment records were found in the configured spreadsheet.'};
 const values=assignment.getDataRange().getValues(),headers=values.shift().map(h=>String(h).trim());
 const idCol=headers.indexOf('Assignment ID'),titleCol=headers.indexOf('Title'),publishedCol=headers.indexOf('Published');
 if(idCol<0||publishedCol<0)return{ok:false,message:'The Assignments sheet is missing the Assignment ID or Published column. Check its header row.'};
 const norm=v=>String(v==null?'':v).trim().toUpperCase();
 const matches=values.map(row=>({row,id:String(row[idCol]==null?'':row[idCol]).trim(),published:row[publishedCol]}))
   .filter(x=>norm(x.id)===norm(id));
 const aRow=matches.find(x=>x.published===true||norm(x.published)==='TRUE');
 if(!aRow){
   const publishedCount=values.filter(row=>row[publishedCol]===true||norm(row[publishedCol])==='TRUE').length;
   const title=matches.length&&titleCol>=0?String(matches[0].row[titleCol]||''):'';
   return{ok:false,message:'Assignment matching failed. Selected ID: '+id+'. Matching rows: '+matches.length+'. Published assignments in this spreadsheet: '+publishedCount+'. '+(matches.length?'The matching assignment is not marked Published.':'The selected ID is not present in this spreadsheet. Please refresh the assignment list and select it again.')};
 }
 const rowObject=Object.fromEntries(headers.map((h,i)=>[h,aRow.row[i] instanceof Date?aRow.row[i].toISOString():aRow.row[i]]));
 const allowed=['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/zip','application/x-zip-compressed'];
 if(!allowed.includes(mime))return{ok:false,message:'File type not accepted. Upload PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX or ZIP.'};
 if(b64.length>7200000)return{ok:false,message:'File is larger than the 5 MB limit. Please compress it or upload a smaller file.'};
 const bytes=Utilities.base64Decode(b64),blob=Utilities.newBlob(bytes,mime,fileName),folder=DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty(CFG.folderProperty)||'');
 const file=folder.createFile(blob);file.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.VIEW);
 const receipt=Utilities.getUuid().replace(/-/g,'').slice(0,16).toUpperCase(),sid=Utilities.getUuid();
 ss.getSheetByName('Assignment Submissions').appendRow([sid,new Date(),id,rowObject.Title,reg,name,fileName,mime,file.getId(),file.getUrl(),receipt,'Submitted','','','']);
 return{ok:true,message:'File submitted. Save your receipt code to check the result.',receiptCode:receipt,submissionId:sid};
}
function ensureReviewColumns_(sh){
 const required=['AI Suggested Marks','AI Feedback','AI Evaluation Status'];
 const headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String);
 required.forEach(h=>{if(!headers.includes(h)){sh.getRange(1,sh.getLastColumn()+1).setValue(h);headers.push(h);}});
 return headers;
}
function facultySubmissions_(p){
 requireFaculty_(p.pin);
 const sh=db_().getSheetByName('Assignment Submissions');
 if(!sh)return{ok:true,submissions:[]};
 ensureReviewColumns_(sh);
 const list=rowsAsObjects_(sh),as=rowsAsObjects_(db_().getSheetByName('Assignments'));
 list.forEach(x=>{const a=as.find(y=>y['Assignment ID']===x['Assignment ID']);x['Maximum Marks']=a?a['Maximum Marks']:'';});
 return{ok:true,submissions:list};
}
function generateAssignmentFeedback_(p){
 requireFaculty_(p.pin);
 const sid=clean_(p.submissionId,100),sh=db_().getSheetByName('Assignment Submissions');
 if(!sid||!sh)return{ok:false,message:'Submission not found.'};
 const headers=ensureReviewColumns_(sh),values=sh.getDataRange().getValues(),rowIndex=values.findIndex((r,i)=>i>0&&String(r[headers.indexOf('Submission ID')])===sid);
 if(rowIndex<1)return{ok:false,message:'Submission not found.'};
 const row=values[rowIndex],obj=Object.fromEntries(headers.map((h,i)=>[h,row[i]]));
 const assignment=rowsAsObjects_(db_().getSheetByName('Assignments')).find(a=>String(a['Assignment ID'])===String(obj['Assignment ID']));
 if(!assignment)return{ok:false,message:'The original assignment details could not be found.'};
 const key=PropertiesService.getScriptProperties().getProperty(CFG.geminiProperty);
 if(!key)return{ok:false,message:'Configure GEMINI_API_KEY in Apps Script Script Properties before generating AI feedback.'};
 let textContent='';
 try{
  if(typeof Drive==='undefined'||!Drive.Files)throw new Error('Enable the Advanced Google service “Drive API” (v2) in Apps Script Services.');
  const source=DriveApp.getFileById(String(obj['Drive File ID']));
  const sourceMime=source.getMimeType();
  // Native Google Docs already contain text: read them directly, without OCR or conversion.
  if(sourceMime==='application/vnd.google-apps.document'){
   textContent=DocumentApp.openById(source.getId()).getBody().getText();
  }else{
   // Convert a copy of the uploaded file to Google Docs for text extraction.
   // Explicitly preserve the original MIME type on the blob so Drive API v2
   // receives the PDF as application/pdf rather than inferring a converted type.
   const blob=source.getBlob();
   blob.setContentType(sourceMime);
   const resource={title:'CP25C08_AI_READ_'+sid,mimeType:'application/vnd.google-apps.document'};
   // First convert without the OCR flag. Drive API v2 can reject OCR
   // when it interprets the conversion target as a Google Docs document.
   // This extracts embedded text from ordinary, text-based PDFs.
   const options={convert:true};
   Logger.log('[CP25C08_CONVERT] sourceMime='+sourceMime+' blobMime='+blob.getContentType()+' fileId='+source.getId()+' OCR=disabled');
   const converted=Drive.Files.insert(resource,blob,options);
   try{
    textContent=DocumentApp.openById(converted.id).getBody().getText();
   }finally{
    try{DriveApp.getFileById(converted.id).setTrashed(true);}catch(cleanupErr){}
   }
  }
 }catch(err){return{ok:false,message:'Could not extract the uploaded document. '+String(err.message||err)};}
 textContent=String(textContent||'').trim().slice(0,28000);
 if(textContent.length<30)return{ok:false,message:'The uploaded file did not yield enough readable text for evaluation. Check that it contains selectable text or a clear scan.'};
 const max=Number(assignment['Maximum Marks'])||0;
 const rubric=String(assignment.Rubric||'').trim()||'No separate rubric supplied. Use the assignment description and maximum marks.';
 const prompt='You are an academic assessment assistant. Evaluate ONLY the student response text provided. Do not assume missing content. Assignment title: '+assignment.Title+'\nAssignment instructions: '+assignment.Description+'\nMaximum marks: '+max+'\nFaculty rubric: '+rubric+'\nStudent: '+obj['Student Name']+' ('+obj['Register Number']+')\nStudent submission text:\n'+textContent+'\nReturn valid JSON only with keys suggestedMarks (number from 0 to '+max+'), strengths (array of concise strings), improvements (array of concise strings), criterionFeedback (array of objects with criterion and comment), overallFeedback (string), confidence (low/medium/high). Be fair, specific, constructive. If the extracted content is incomplete or irrelevant, reflect that and lower confidence. Suggested marks are advisory only; faculty makes the final decision.';
 let response,code,usedModel='';
 const models=['gemini-3.8-flash','gemini-3.5-flash-lite'];
 let lastError='';
 for(let modelIndex=0;modelIndex<models.length;modelIndex++){
  const model=models[modelIndex];
  const url='https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent?key='+encodeURIComponent(key);
  for(let attempt=0;attempt<3;attempt++){
   response=UrlFetchApp.fetch(url,{method:'post',contentType:'application/json',payload:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:0.2}}),muteHttpExceptions:true});
   code=response.getResponseCode();
   Logger.log('[CP25C08_FEEDBACK] model='+model+' attempt='+(attempt+1)+' status='+code+' submissionId='+sid);
   if(code>=200&&code<300){usedModel=model;break;}
   const rawBody=response.getContentText();
   let detail=rawBody.slice(0,700);
   try{const parsed=JSON.parse(rawBody);detail=String((parsed.error&&parsed.error.message)||parsed.message||detail).slice(0,700);}catch(parseErr){}
   lastError='Gemini '+model+' HTTP '+code+': '+detail;
   // A quota-exhausted model will not recover through retries; try the fallback model.
   if(code===429)break;
   if(![500,502,503,504].includes(code)||attempt===2)break;
   const waitMs=1500*Math.pow(2,attempt)+Math.floor(Math.random()*500);
   Logger.log('[CP25C08_FEEDBACK] Temporary Gemini error; retrying after '+waitMs+'ms');
   Utilities.sleep(waitMs);
  }
  if(usedModel)break;
  Logger.log('[CP25C08_FEEDBACK] Switching model after failure: '+model);
 }
 if(!usedModel)return{ok:false,message:lastError+' The primary and fallback models are unavailable or over quota. Check Google AI Studio usage and billing, or wait for the quota reset.'};
 Logger.log('[CP25C08_FEEDBACK] Evaluation generated with '+usedModel+' for submissionId='+sid);
 const data=JSON.parse(response.getContentText()),answer=data.candidates&&data.candidates[0]&&data.candidates[0].content.parts.map(x=>x.text||'').join('');
 if(!answer)return{ok:false,message:'AI did not return an evaluation.'};
 let evaluation;try{evaluation=JSON.parse(answer);}catch(e){return{ok:false,message:'AI returned an unreadable evaluation. Please retry.'};}
 const marks=Number(evaluation.suggestedMarks);
 if(!Number.isFinite(marks)||marks<0||marks>max)return{ok:false,message:'AI returned marks outside the assignment maximum. Please retry.'};
 const feedback='Strengths: '+(evaluation.strengths||[]).join('; ')+'\nAreas to improve: '+(evaluation.improvements||[]).join('; ')+'\nCriterion feedback: '+(evaluation.criterionFeedback||[]).map(x=>x.criterion+': '+x.comment).join(' | ')+'\nOverall: '+String(evaluation.overallFeedback||'');
 const colMarks=headers.indexOf('AI Suggested Marks')+1,colFeedback=headers.indexOf('AI Feedback')+1,colStatus=headers.indexOf('AI Evaluation Status')+1;
 sh.getRange(rowIndex+1,colMarks).setValue(marks);sh.getRange(rowIndex+1,colFeedback).setValue(feedback);sh.getRange(rowIndex+1,colStatus).setValue('Feedback draft ready – awaiting faculty verification');
 return{ok:true,suggestedMarks:marks,feedback,confidence:evaluation.confidence||'not stated',message:'Feedback draft prepared. Review the submission, edit the marks and feedback, and publish only after verification.'};
}
function releaseResult_(p){
 requireFaculty_(p.pin);const sid=clean_(p.submissionId,80),marks=Number(p.marks),feedback=clean_(p.feedback,10000);
 if(!sid||!Number.isFinite(marks)||marks<0||!feedback)return{ok:false,message:'Enter valid marks and feedback before releasing.'};
 const sh=db_().getSheetByName('Assignment Submissions'),values=sh.getDataRange().getValues(),head=values[0],i=head.indexOf('Submission ID'),m=head.indexOf('Marks'),f=head.indexOf('Faculty Feedback'),s=head.indexOf('Status'),rel=head.indexOf('Released At'),maxCol=head.indexOf('Assignment ID');
 const row=values.findIndex((r,n)=>n>0&&String(r[i])===sid);if(row<1)return{ok:false,message:'Submission not found.'};
 const assignment=rowsAsObjects_(db_().getSheetByName('Assignments')).find(x=>x['Assignment ID']===values[row][maxCol]);if(marks>Number(assignment['Maximum Marks']))return{ok:false,message:'Marks cannot exceed the assignment maximum.'};
 sh.getRange(row+1,m+1).setValue(marks);sh.getRange(row+1,f+1).setValue(feedback);sh.getRange(row+1,s+1).setValue('Released');sh.getRange(row+1,rel+1).setValue(new Date());return{ok:true,message:'Result released.'};
}
function releasedResult_(p){
 const reg=clean_(p.registerNumber,40),receipt=clean_(p.receiptCode,40);if(!reg||!receipt)return{ok:false,message:'Enter register number and receipt code.'};
 const sh=db_().getSheetByName('Assignment Submissions'),rows=rowsAsObjects_(sh),r=rows.find(x=>String(x['Register Number']).toLowerCase()===reg.toLowerCase()&&String(x['Receipt Code'])===receipt&&x.Status==='Released');
 if(!r)return{ok:false,message:'No released result matches those details yet.'};
 return{ok:true,result:{assignmentTitle:r['Assignment Title'],fileName:r['File Name'],marks:r.Marks,feedback:r['Faculty Feedback'],releasedAt:r['Released At']}};
}
function askClassQuestion_(p,requestId){
 const started=Date.now();
 Logger.log('[CP25C08_DIAG] askClassQuestion_ START requestId='+String(requestId||''));
 const question=clean_(p.question,1200);
 if(!question){Logger.log('[CP25C08_DIAG] ask stopped: empty question');return{ok:false,message:'Enter a course-related question.'};}
 const key=PropertiesService.getScriptProperties().getProperty(CFG.geminiProperty);
 Logger.log('[CP25C08_DIAG] Gemini key configured='+Boolean(key)+' questionLength='+question.length+' requestId='+String(requestId||''));
 if(!key)return{ok:false,message:'AI doubt clarification is not configured yet. The course administrator must add GEMINI_API_KEY in Apps Script Script Properties.'};
 const prompt='You are a teaching assistant for CP25C08 Advanced Software Testing and Quality Assurance (M.E. Computer Science and Engineering). Answer the student question accurately and clearly. Explain concepts step by step, use a small example where helpful, and do not invent syllabus-specific facts. If uncertain, say so. Student question: '+question;
 const url='https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key='+encodeURIComponent(key);
 Logger.log('[CP25C08_DIAG] Gemini fetch START requestId='+String(requestId||''));
 try{
  let response;
  let code;

  // Retry temporary Gemini capacity/rate-limit errors with exponential backoff.
  for(let attempt=0;attempt<3;attempt++){
   response=UrlFetchApp.fetch(url,{
    method:'post',
    contentType:'application/json',
    payload:JSON.stringify({contents:[{parts:[{text:prompt}]}]}),
    muteHttpExceptions:true
   });
   code=response.getResponseCode();
   Logger.log('[CP25C08_DIAG] Gemini attempt='+ (attempt+1) +' status='+code+' requestId='+String(requestId||''));

   // Retry only transient service and rate-limit responses.
   if(![429,500,502,503,504].includes(code)||attempt===2)break;

   const waitMs=(1500*Math.pow(2,attempt))+Math.floor(Math.random()*500);
   Logger.log('[CP25C08_DIAG] Gemini transient error; retrying after '+waitMs+'ms');
   Utilities.sleep(waitMs);
  }
  Logger.log('[CP25C08_DIAG] Gemini fetch END status='+code+' elapsedMs='+(Date.now()-started)+' requestId='+String(requestId||''));
  if(code<200||code>=300){
   const rawBody=response.getContentText();
   Logger.log('[CP25C08_DIAG] Gemini HTTP ERROR body='+rawBody.slice(0,1200));
   let detail='No additional error details were returned.';
   try{
    const parsedError=JSON.parse(rawBody);
    detail=String((parsedError.error&&parsedError.error.message)||parsedError.message||detail).slice(0,700);
   }catch(parseErr){
    if(rawBody)detail=rawBody.slice(0,700);
   }
   return{ok:false,message:'Gemini API HTTP '+code+': '+detail};
  }
  const data=JSON.parse(response.getContentText());
  const answer=data.candidates&&data.candidates[0]&&data.candidates[0].content&&data.candidates[0].content.parts.map(x=>x.text||'').join('\n');
  Logger.log('[CP25C08_DIAG] Gemini parsed answer='+Boolean(answer)+' elapsedMs='+(Date.now()-started)+' requestId='+String(requestId||''));
  return answer?{ok:true,answer}:{ok:false,message:'The AI service did not return an answer.'};
 }catch(err){
  Logger.log('[CP25C08_DIAG] Gemini EXCEPTION elapsedMs='+(Date.now()-started)+' requestId='+String(requestId||'')+' error='+String(err&&err.stack||err));
  return{ok:false,message:'Gemini request failed: '+String(err.message||err)};
 }
}

/** Read-only faculty reporting payload. Does not create columns or write to sheets. */
function getReportData_(p){
 requireFaculty_(p.pin);
 const ss=db_(),read=name=>rowsAsObjects_(ss.getSheetByName(name));
 const assignmentRows=read('Assignments'),assignmentMap={};
 assignmentRows.forEach(a=>assignmentMap[String(a['Assignment ID'])]=a);
 const assignmentSubmissions=read('Assignment Submissions').map(x=>{
  const a=assignmentMap[String(x['Assignment ID'])]||{};
  return {'Submission ID':x['Submission ID'],'Submitted At':x['Submitted At'],'Assignment ID':x['Assignment ID'],
   'Assignment Title':x['Assignment Title'],'Register Number':x['Register Number'],'Student Name':x['Student Name'],
   'File Name':x['File Name'],'Status':x.Status,'Marks':x.Marks,'Maximum Marks':a['Maximum Marks']||'',
   'Faculty Feedback':x['Faculty Feedback'],'Released At':x['Released At'],
   'AI Suggested Marks':x['AI Suggested Marks'],'AI Evaluation Status':x['AI Evaluation Status']};
 });
 return {ok:true,generatedAt:new Date().toISOString(),students:read('Students'),
  practicalSubmissions:read('Submissions'),quizAttempts:read('Quiz Attempts'),
  quizResponses:read('Quiz Responses'),assignments:assignmentRows,assignmentSubmissions};
}

function requireFaculty_(pin){const saved=PropertiesService.getScriptProperties().getProperty(CFG.pinProperty);if(!saved||String(pin||'')!==saved)throw new Error('Faculty PIN is incorrect or has not been configured.');}
function db_(){const id=PropertiesService.getScriptProperties().getProperty(CFG.spreadsheetProperty);if(!id)throw new Error('Run setupCP25C08() first.');return SpreadsheetApp.openById(id);}
function rowsAsObjects_(sh){if(!sh||sh.getLastRow()<2)return[];const v=sh.getDataRange().getValues(),h=v.shift();return v.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i] instanceof Date?r[i].toISOString():r[i]])));}
function band_(n){return n>=90?'Excellent':n>=75?'Very Good':n>=60?'Good':n>=50?'Satisfactory':'Needs Improvement';}
function clean_(v,max){return String(v||'').trim().replace(/[<>]/g,'').slice(0,max);}
function bridge_(data,requestId){const message={type:'CP25C08_CLASS_AGENT_RESULT',requestId:String(requestId||''),data};const payload=JSON.stringify(message).replace(/</g,'\\u003c');const html='<!doctype html><html><head><meta charset="utf-8"></head><body><script>(function(){var message='+payload+';try{window.top.postMessage(message,"*");}catch(e){}})();</script></body></html>';return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);}


function saveQuizAttempt_(p){
 const reg=clean_(p.registerNumber,40),name=clean_(p.studentName,100),section=clean_(p.studentClass,60);
 const unit=String(p.unitId||''),title=clean_(p.unitTitle,160);
 const results=Array.isArray(p.questionResults)?p.questionResults:[];
 if(!reg||!name||!section||!title)return{ok:false,message:'Register number, student name, class/section and unit are required.'};
 if(!['I','II','III','IV','V','VI'].includes(unit))return{ok:false,message:'Invalid unit ID.'};
 if(results.length!==20)return{ok:false,message:'Expected 20 question responses; received '+results.length+'.'};
 const validCO=['CO1','CO2','CO3','CO4'];
 const rows=[];
 for(let i=0;i<results.length;i++){
  const r=results[i]||{};
  if(typeof r.isCorrect!=='boolean'||!validCO.includes(String(r.co))||!/^K[1-6]$/.test(String(r.bloom)))
   return{ok:false,message:'Invalid OBE mapping or correctness value in question '+(i+1)+'.'};
  rows.push([clean_(r.questionId,60),clean_(r.question,1200),clean_(r.selectedAnswer,500),clean_(r.correctAnswer,500),r.isCorrect,String(r.co),String(r.bloom),clean_(r.difficulty,30)]);
 }
 const correct=rows.filter(r=>r[4]===true).length;
 const score=Number(p.score);
 if(!Number.isFinite(score)||score<0||score>10000)return{ok:false,message:'Invalid quiz score.'};
 const ss=db_(),attempts=ss.getSheetByName('Quiz Attempts'),answers=ss.getSheetByName('Quiz Responses');
 if(!attempts||!answers)throw new Error('Quiz sheets missing. Run setupCP25C08().');
 const id=Utilities.getUuid(),now=new Date(),accuracy=Math.round(correct/20*100);
 attempts.appendRow([id,now,reg,name,section,unit,title,score,clean_(p.badge,30),20,correct,accuracy]);
 const responseRows=rows.map(r=>[id,now,reg,name,section,unit,...r]);
 answers.getRange(answers.getLastRow()+1,1,responseRows.length,responseRows[0].length).setValues(responseRows);
 const students=ss.getSheetByName('Students'),existing=students.getDataRange().getValues();
 const idx=existing.findIndex((r,i)=>i>0&&String(r[0]).toLowerCase()===reg.toLowerCase());
 if(idx<0)students.appendRow([reg,name,section,now]);else students.getRange(idx+1,2,1,2).setValues([[name,section]]);
 refreshQuizAnalytics_();
 return{ok:true,message:'Quiz result saved successfully.',attemptId:id,correctAnswers:correct,accuracy:accuracy};
}
function refreshQuizAnalytics_(){
 const ss=db_(),attempts=rowsAsObjects_(ss.getSheetByName('Quiz Attempts')),responses=rowsAsObjects_(ss.getSheetByName('Quiz Responses'));
 const names={I:'Unit I',II:'Unit II',III:'Unit III',IV:'Unit IV',V:'Unit V',VI:'Unit VI'};
 const units=['I','II','III','IV','V','VI'].map(u=>{
  const a=attempts.filter(x=>String(x['Unit ID'])===u),r=responses.filter(x=>String(x['Unit ID'])===u),correct=r.filter(x=>String(x['Correct?']).toUpperCase()==='TRUE').length;
  return[u,names[u],a.length,new Set(a.map(x=>x['Register Number'])).size,a.length?Number((a.reduce((s,x)=>s+Number(x.Score||0),0)/a.length).toFixed(2)):0,r.length?Number((correct/r.length*100).toFixed(2)):0,correct,r.length];
 });
 writeQuizSheet_(ss,'Unit-wise Analysis',['Unit','Unit Title','Attempts','Unique Students','Average Score','Average Accuracy %','Correct Responses','Total Responses'],units);
 const co=['CO1','CO2','CO3','CO4'].map(k=>{const r=responses.filter(x=>String(x.CO)===k),n=r.filter(x=>String(x['Correct?']).toUpperCase()==='TRUE').length;return[k,n,r.length,r.length?Number((n/r.length*100).toFixed(2)):0];});
 writeQuizSheet_(ss,'CO-wise Attainment',['Course Outcome','Correct Responses','Total Responses','Attainment %'],co);
 const groups={};responses.forEach(x=>{const k=String(x['Unit ID'])+'|'+String(x['Question ID']);if(!groups[k])groups[k]={u:x['Unit ID'],id:x['Question ID'],q:x.Question,co:x.CO,n:0,bad:0,students:new Set()};const g=groups[k];g.n++;if(String(x['Correct?']).toUpperCase()!=='TRUE'){g.bad++;g.students.add(String(x['Register Number']));}});
 const qr=Object.values(groups).sort((a,b)=>b.bad-a.bad).map(x=>[x.u,x.id,x.q,x.co,x.n,x.bad,x.n?Number((x.bad/x.n*100).toFixed(2)):0,x.students.size]);
 writeQuizSheet_(ss,'Question Analysis',['Unit','Question ID','Question','CO','Total Responses','Incorrect Responses','Incorrect %','Students Affected'],qr);
}
function writeQuizSheet_(ss,name,headers,rows){
 let sh=ss.getSheetByName(name);if(!sh)sh=ss.insertSheet(name);
 sh.clearContents();sh.getRange(1,1,1,headers.length).setValues([headers]);
 if(rows.length)sh.getRange(2,1,rows.length,headers.length).setValues(rows);
 sh.setFrozenRows(1);sh.getRange(1,1,1,headers.length).setFontWeight('bold').setWrap(true);sh.autoResizeColumns(1,headers.length);
}
