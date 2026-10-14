/** Stateless, signed progress tokens. No student profiles or answers are stored. */
import crypto from 'node:crypto';
const SECRET = process.env.WINSPIRE_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const STEPS = ['predict','observe','explain','apply','complete'];
const MAX_AGE_SECONDS = 6 * 3600;
function encode(state) {
  const payload = Buffer.from(JSON.stringify(state)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
function decode(token) {
  if (typeof token !== 'string' || token.length > 2048) throw Error('invalid_progress_token');
  const parts = token.split('.');
  if (parts.length !== 2) throw Error('invalid_progress_token');
  const [payload,sig] = parts;
  const expected = crypto.createHmac('sha256', SECRET).update(payload).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given,expected)) throw Error('invalid_progress_token');
  const obj = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (obj.v !== 1 || obj.topic !== 'friction' || !STEPS.includes(obj.step) || !Number.isFinite(obj.iat) || Math.abs(Date.now()/1000-obj.iat)>MAX_AGE_SECONDS) throw Error('expired_or_invalid_progress');
  return obj;
}
const prompts = {
  predict: {title:'Discovery 01 · Why does a rolling ball stop?', action:'Imagine rolling a ball on a playground. It slows down even though nobody touches it. Predict what might be slowing it down and give one reason in your own words. Do not reveal the answer yet.', requires:'prediction'},
  observe: {title:'Try the observation',action:'Safe observation: roll the SAME ball gently on a smooth indoor floor and on a thick towel, starting from the same marked line with as similar a gentle push as possible. Keep the pathway clear. Which surface made the ball stop sooner? Describe what you actually noticed. If you cannot try it, describe what you predict would happen and label it a prediction, not an observation.',requires:'observation_or_explicit_prediction'},
  explain: {title:'Explain what you noticed', action:'The ball generally slows more quickly on a thick towel than on a smooth hard floor because surface deformation and rolling resistance differ. Air resistance also acts. In your own words, why could the two surfaces make a difference? Do not grade an MCQ as understanding.', requires:'own_words_explanation'},
  apply: {title:'Apply to a new example', action:'A child rolls the same toy car on a hard floor and a soft carpet. Explain which might roll farther and why, using the idea you discovered. No answer choices.',requires:'independent_application'},
  complete: {title:'You discovered it ✓',action:'Takeaway: A rolling ball slows because contact with the surface creates rolling resistance, and air resistance contributes. My Winspire Notebook: “A ball usually rolls farther on a hard smooth floor than a soft towel because the resistances differ.” Offer Wonder Again choices (shoes on wet floors; bicycle brakes; oil in machines), but do NOT start one. STOP.',requires:'none'}
};
export function discoveryStep({action,progress_token,learner_response}) {
  if (action==='start') {
    if (progress_token || learner_response) return {ok:false,error:'start_requires_no_progress_or_answer'};
    const state={v:1,topic:'friction',step:'predict',iat:Math.floor(Date.now()/1000)};
    return {ok:true,step:state.step,progress_token:encode(state),...prompts[state.step],stop_after_this_step:true,mastery_verified:false};
  }
  if (action!=='continue') return {ok:false,error:'action_must_be_start_or_continue'};
  let state;
  try { state=decode(progress_token); } catch(e) { return {ok:false,error:e.message,reset_hint:'Start a new discovery.'}; }
  if (state.step==='complete') return {ok:false,error:'discovery_finished_choose_new_topic_explicitly'};
  const response=String(learner_response??'').trim();
  if (response.length<8) return {ok:false,error:'learner_response_required',current_step:state.step,request:'Ask the learner for a short explanation in their own words before advancing.'};
  if (response.length>2000) return {ok:false,error:'learner_response_too_long'};
  const next=STEPS[STEPS.indexOf(state.step)+1];
  const newState={...state,step:next};
  return {ok:true,step:next,progress_token:encode(newState),...prompts[next],stop_after_this_step:true,mastery_verified:false,notice:next==='complete'?'The tool enforces stage order but does NOT independently verify scientific correctness. Review the learner answer before claiming mastery.':'The next stage is unlocked, not automatically mastered. Do not add an additional question or next stage.'};
}
export function selfTestController() {
  const first=discoveryStep({action:'start'});
  if(!first.ok||first.step!=='predict')throw Error('start');
  const blocked=discoveryStep({action:'continue',progress_token:first.progress_token,learner_response:'B'});
  if(blocked.ok)throw Error('bare MCQ must not advance');
  let cur=first;
  for (const expected of STEPS.slice(1)) {
    cur=discoveryStep({action:'continue',progress_token:cur.progress_token,learner_response:'I think the surface creates resistance.'});
    if(!cur.ok||cur.step!==expected)throw Error('step progression '+expected);
  }
  if(discoveryStep({action:'continue',progress_token:cur.progress_token,learner_response:'Please continue'}).ok)throw Error('must stop');
  if(discoveryStep({action:'continue',progress_token:first.progress_token+'a',learner_response:'Some explanation'}).ok)throw Error('tamper');
  return 'PASS 7 controller checks';
}
