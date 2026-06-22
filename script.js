/**
 * HealthPilot AI - 健康 × 学习融合规则引擎
 * 《人工智能基础》课程期末作品
 */
(function () {
  'use strict';

  const state = {
    healthInfo: null,
    goals: [],
    learningInfo: null,
    examPlan: null,
    examData: null,
    preliminaryReport: null,
    fullReport: null
  };

  const wizardState = { currentStep: 1, maxUnlocked: 1 };
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    setTimeout(() => $('#loading-overlay').classList.add('hidden'), 1800);
    bindEvents();
    initNavToggle();
    updateStepUI();
  }

  function bindEvents() {
    $('#heroStartBtn').addEventListener('click', () => { goToStep(1); scrollTo('#wizard'); });
    $('#generatePreliminaryBtn').addEventListener('click', handleGeneratePreliminary);
    $('#step1NextBtn').addEventListener('click', () => goToStep(2));
    $('#step2PrevBtn').addEventListener('click', () => goToStep(1));
    $('#step2NextBtn').addEventListener('click', handleStep2Next);
    $('#step3PrevBtn').addEventListener('click', () => goToStep(2));
    $('#step3NextBtn').addEventListener('click', handleStep3Next);
    $('#step4PrevBtn').addEventListener('click', () => goToStep(3));
    $('#step4SkipBtn').addEventListener('click', () => { state.examData = null; unlockStep(5); goToStep(5); showToast('已跳过体检数据'); });
    $('#step4NextBtn').addEventListener('click', handleStep4Next);
    $('#generateFullReportBtn').addEventListener('click', handleGenerateFullReport);
    $('#uploadReportBtn').addEventListener('click', () => showModal('上传体检报告', '未来版本支持 PDF 自动解析。届时您可直接上传 PDF 或图片格式的体检报告，AI 将自动提取关键指标。'));
    $('#modalClose').addEventListener('click', closeModal);
    $('#modalBackdrop').addEventListener('click', closeModal);

    $$('.step-item').forEach(el => el.addEventListener('click', () => {
      const step = parseInt(el.dataset.step, 10);
      if (step <= wizardState.maxUnlocked) goToStep(step);
    }));
    $$('.step-panel-header').forEach(h => h.addEventListener('click', () => {
      const panel = h.closest('.step-panel');
      const step = parseInt(panel.dataset.step, 10);
      if (step <= wizardState.maxUnlocked && !panel.classList.contains('locked')) goToStep(step);
    }));
    $$('.nav-links a').forEach(a => a.addEventListener('click', (e) => {
      e.preventDefault();
      if (a.dataset.stepLink) goToStep(parseInt(a.dataset.stepLink, 10));
      else scrollTo(a.getAttribute('href'));
      $$('.nav-links')[0]?.classList.remove('open');
    }));
  }

  function initNavToggle() {
    $('#navToggle')?.addEventListener('click', () => $$('.nav-links')[0]?.classList.toggle('open'));
  }

  function goToStep(step) {
    if (step < 1 || step > 5 || step > wizardState.maxUnlocked) return;
    wizardState.currentStep = step;
    updateStepUI();
    setTimeout(() => scrollTo(`#step-${step}`), 80);
  }

  function unlockStep(step) {
    wizardState.maxUnlocked = Math.max(wizardState.maxUnlocked, step);
    updateStepUI();
  }

  function updateStepUI() {
    $$('.step-panel').forEach(p => {
      const s = parseInt(p.dataset.step, 10);
      p.classList.remove('active', 'completed');
      if (s === wizardState.currentStep) { p.classList.add('active'); p.classList.remove('collapsed', 'locked'); }
      else if (s <= wizardState.maxUnlocked) { p.classList.add('collapsed'); p.classList.remove('locked', 'active'); if (s < wizardState.currentStep) p.classList.add('completed'); }
      else { p.classList.add('collapsed', 'locked'); p.classList.remove('active'); }
    });
    $$('.step-item').forEach(item => {
      const s = parseInt(item.dataset.step, 10);
      item.classList.remove('active', 'completed', 'locked');
      item.disabled = s > wizardState.maxUnlocked;
      if (s === wizardState.currentStep) item.classList.add('active');
      else if (s < wizardState.currentStep) item.classList.add('completed');
      if (s > wizardState.maxUnlocked) item.classList.add('locked');
    });
    const fill = $('#stepProgressFill');
    if (fill) fill.style.width = ((wizardState.currentStep - 1) / 4) * 100 + '%';
  }

  function scrollTo(sel) { $(sel)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }

  function showToast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.remove('hidden'); t.classList.add('show');
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.classList.add('hidden'), 400); }, 3000);
  }

  function showModal(title, content) {
    $('#modalBody').innerHTML = `<h3 class="modal-title">${title}</h3><p class="modal-text">${content}</p>`;
    $('#modal').classList.remove('hidden');
  }
  function closeModal() { $('#modal').classList.add('hidden'); }

  function showAIProcessing(text) {
    const el = $('#aiProcessingText');
    if (el) el.textContent = text || 'AI 正在分析...';
    $('#ai-processing')?.classList.remove('hidden');
  }
  function hideAIProcessing() { $('#ai-processing')?.classList.add('hidden'); }

  function simulateLoading(btn, cb, ms, text) {
    btn.classList.add('btn-loading'); btn.disabled = true;
    btn.dataset.original = btn.innerHTML;
    showAIProcessing(text);
    setTimeout(() => { cb(); hideAIProcessing(); btn.classList.remove('btn-loading'); btn.disabled = false; btn.innerHTML = btn.dataset.original; }, ms || 2000);
  }

  function getRadio(name) {
    return document.querySelector(`input[name="${name}"]:checked`)?.value || null;
  }

  function getGoals() {
    return Array.from(document.querySelectorAll('input[name="goal"]:checked')).map(e => e.value);
  }

  function validateHealthInfo() {
    const age = parseInt($('#age').value, 10);
    const height = parseFloat($('#height').value);
    const weight = parseFloat($('#weight').value);
    if (!age || age < 1 || age > 120) { showToast('请输入有效年龄'); return null; }
    if (!height || height < 50 || height > 250) { showToast('请输入有效身高'); return null; }
    if (!weight || weight < 20 || weight > 300) { showToast('请输入有效体重'); return null; }
    return {
      age, height, weight,
      gender: getRadio('gender'),
      smoking: getRadio('smoking'),
      drinking: getRadio('drinking'),
      exercise: getRadio('exercise'),
      sleepDuration: getRadio('sleepDuration'),
      bedtime: getRadio('bedtime'),
      sleepQuality: getRadio('sleepQuality'),
      diseases: ($('#diseases').value || '').trim()
    };
  }

  function collectLearningInfo() {
    return {
      fatigue: getRadio('fatigue'),
      examWorry: getRadio('examWorry'),
      procrastination: getRadio('procrastination'),
      distraction: getRadio('distraction'),
      stress: getRadio('stress')
    };
  }

  function collectExamPlan() {
    const days = parseInt($('#daysToExam').value, 10);
    const count = parseInt($('#courseCount').value, 10);
    const courses = [];
    [['course1Name','course1Hours'],['course2Name','course2Hours'],['course3Name','course3Hours']].forEach(([n,h]) => {
      const name = $(`#${n}`).value.trim();
      const hours = parseFloat($(`#${h}`).value);
      if (name && hours > 0) courses.push({ name, hours });
    });
    if (!days && !count && !courses.length) return null;
    return { daysToExam: days || 7, courseCount: count || courses.length, courses };
  }

  function collectExamData() {
    const fields = ['systolic','diastolic','glucose','cholesterol','triglyceride','alt','ast'];
    const data = {}; let has = false;
    fields.forEach(f => { const v = parseFloat($('#'+f).value); if (!isNaN(v) && v > 0) { data[f] = v; has = true; } });
    return has ? data : null;
  }

  // ===== 规则引擎：BMI =====
  function calcBMI(w, hCm) { const h = hCm/100; return Math.round(w/(h*h)*10)/10; }
  function classifyBMI(bmi) {
    if (bmi < 18.5) return { category:'偏瘦', class:'underweight' };
    if (bmi < 24) return { category:'正常', class:'normal' };
    if (bmi < 28) return { category:'超重', class:'overweight' };
    return { category:'肥胖', class:'obese' };
  }
  function bmiToPercent(bmi) { return Math.max(2, Math.min(98, ((bmi-15)/20)*100)); }

  // ===== 规则引擎：健康评分 =====
  function calcHealthScore(info, examData, learning) {
    let score = 100;
    const bmiInfo = classifyBMI(calcBMI(info.weight, info.height));
    if (bmiInfo.class === 'underweight') score -= 8;
    else if (bmiInfo.class === 'overweight') score -= 12;
    else if (bmiInfo.class === 'obese') score -= 20;

    const pen = { smoking:{none:0,occasional:10,frequent:20}, drinking:{none:0,occasional:5,frequent:12}, exercise:{none:15,light:5,active:0} };
    score -= pen.smoking[info.smoking]||0;
    score -= pen.drinking[info.drinking]||0;
    score -= pen.exercise[info.exercise]||0;

    const sleepPen = { lt5:18, h5_6:12, h6_7:5, h7_8:0, gt8:3 };
    score -= sleepPen[info.sleepDuration]||0;
    const bedPen = { early:0, normal:0, late:8, veryLate:12 };
    score -= bedPen[info.bedtime]||0;
    const qualPen = { good:0, normal:5, poor:10 };
    score -= qualPen[info.sleepQuality]||0;

    if (info.diseases) ['高血压','糖尿病','心脏','癌','肝','肾'].forEach(k => { if (info.diseases.includes(k)) score -= 6; });
    if (info.age > 60) score -= 5; else if (info.age > 45) score -= 3;

    if (examData) analyzeExamMetrics(examData).forEach(r => { score -= r.level==='high'?10:r.level==='medium'?5:0; });

    if (learning) {
      const lPen = { never:0, occasional:3, often:8, no:0, normal:4, yes:8, very:6, none:0 };
      score -= lPen[learning.fatigue]||0;
      score -= lPen[learning.stress]||0;
      score -= (lPen[learning.distraction]||0) * 0.5;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  function getScoreClass(s) { return s>=85?'excellent':s>=70?'good':s>=55?'fair':'poor'; }
  function getScoreLabel(s) { return s>=85?'优秀':s>=70?'良好':s>=55?'一般':'需改善'; }
  function getRiskLevel(score, examRisks, learning) {
    let hi=0, med=0;
    examRisks?.forEach(r => { if(r.level==='high')hi++; else if(r.level==='medium')med++; });
    if (learning) {
      if (['often','yes','very'].includes(learning.fatigue)||learning.stress==='yes') hi++;
      if (learning.distraction==='often'||learning.procrastination==='often') med++;
    }
    if (score<50||hi>=2) return 'high';
    if (score<70||hi>=1||med>=2) return 'medium';
    return 'low';
  }
  function getRiskLabel(l) { return {low:'健康',medium:'中风险',high:'高风险'}[l]||'未知'; }

  // ===== 规则引擎：体检 =====
  function analyzeExamMetrics(data) {
    const r = [];
    if (data.systolic !== undefined && data.diastolic !== undefined) {
      const sys=data.systolic, dia=data.diastolic;
      let level='low', status='血压正常';
      if (sys>=140||dia>=90) { level='high'; status='高血压'; }
      else if (sys>=130||dia>=85||sys<90||dia<60) { level='medium'; status=sys<90?'血压偏低':'正常高值'; }
      r.push({ type:'血压', level, status, value:`${sys}/${dia} mmHg` });
    }
    if (data.glucose !== undefined) {
      const g=data.glucose; let level='low', status='空腹血糖正常';
      if (g>=7.0) { level='high'; status='血糖偏高'; } else if (g>=6.1||g<3.9) { level='medium'; status='血糖异常'; }
      r.push({ type:'血糖', level, status, value:`${g} mmol/L` });
    }
    if (data.cholesterol !== undefined || data.triglyceride !== undefined) {
      let level='low', issues=[];
      if (data.cholesterol>=6.2) { level='high'; issues.push('胆固醇升高'); }
      else if (data.cholesterol>=5.2) { level='medium'; issues.push('胆固醇边缘升高'); }
      if (data.triglyceride>=2.3) { level='high'; issues.push('甘油三酯升高'); }
      else if (data.triglyceride>=1.7&&level!=='high') { level='medium'; issues.push('甘油三酯边缘升高'); }
      r.push({ type:'血脂', level:issues.length?level:'low', status:issues.length?issues.join('、'):'血脂正常', value:'' });
    }
    if (data.alt !== undefined || data.ast !== undefined) {
      let level='low', issues=[];
      if ((data.alt>120)||(data.ast>120)) { level='high'; issues.push('肝酶明显升高'); }
      else if ((data.alt>40)||(data.ast>40)) { level='medium'; issues.push('肝酶轻度升高'); }
      r.push({ type:'肝功能', level:issues.length?level:'low', status:issues.length?issues.join('、'):'肝功能正常', value:'' });
    }
    return r;
  }

  // ===== 规则引擎：双维度分析 =====
  function analyzeHealthDimension(info, bmiInfo, examRisks) {
    const body = bmiInfo.class==='normal'?'身体状态良好，BMI处于理想范围':
      bmiInfo.class==='underweight'?'体重偏轻，需关注营养摄入':
      bmiInfo.class==='overweight'?'体重超重，建议控制热量与增加运动':'肥胖状态，多种慢性病风险显著升高';

    let metabolic = '代谢风险较低';
    if (examRisks?.some(r=>['血糖','血脂'].includes(r.type)&&r.level!=='low')) metabolic = '存在代谢异常信号，需关注血糖/血脂';
    else if (bmiInfo.class==='overweight'||bmiInfo.class==='obese') metabolic = '超重可能增加代谢综合征风险';

    let lifestyle = '生活方式较为健康';
    const risks = [];
    if (info.smoking!=='none') risks.push('吸烟');
    if (info.exercise==='none') risks.push('缺乏运动');
    if (['lt5','h5_6'].includes(info.sleepDuration)||info.sleepQuality==='poor') risks.push('睡眠不足/质量差');
    if (info.bedtime==='late'||info.bedtime==='veryLate') risks.push('作息偏晚');
    if (risks.length) lifestyle = '生活方式风险：' + risks.join('、');

    return { body, metabolic, lifestyle };
  }

  function analyzeLearningDimension(learning) {
    const map = { never:'低', occasional:'中', often:'高', no:'低', normal:'中', yes:'高', very:'高' };
    const focus = map[learning.distraction]==='高'||map[learning.procrastination]==='高'?'专注力风险较高，建议减少干扰源、使用番茄钟':'专注力风险可控';
    const fatigue = map[learning.fatigue]==='高'?'疲劳风险较高，需优先保障睡眠与休息':'疲劳风险较低';
    const stress = map[learning.stress]==='高'||map[learning.examWorry]==='高'?'压力风险较高，建议主动调节与寻求支持':'压力风险可控';
    return { focus, fatigue, stress };
  }

  // ===== 规则引擎：建议生成 =====
  const GOAL_NAMES = { 'fat-loss':'减脂', muscle:'增肌', sleep:'改善睡眠', bp:'控制血压', sugar:'控制血糖', lipid:'控制血脂', study:'提升学习效率', maintain:'保持健康' };

  function generateDietAdvice(info, bmiInfo, goals) {
    const tips = [];
    if (bmiInfo.class==='overweight'||bmiInfo.class==='obese'||goals.includes('fat-loss')) {
      tips.push('控制总热量，减少精制碳水和油炸食品'); tips.push('增加蔬菜和优质蛋白');
    } else if (bmiInfo.class==='underweight') tips.push('适当增加优质蛋白和健康脂肪');
    else tips.push('保持均衡饮食，每日多种蔬菜水果');
    if (goals.includes('bp')||info.diseases?.includes('高血压')) tips.push('低盐饮食，每日钠<5g');
    if (goals.includes('sugar')) tips.push('控制碳水，选择低GI食物');
    if (goals.includes('study')) tips.push('避免高糖零食，稳定血糖有助于专注');
    tips.push('每日饮水1500-2000ml');
    return tips;
  }

  function generateExerciseAdvice(info, bmiInfo, goals) {
    const tips = [];
    if (info.exercise==='none') tips.push('从每天步行30分钟开始');
    else if (info.exercise==='light') tips.push('逐步增加到每周150分钟中等强度运动');
    else tips.push('运动习惯良好，请保持');
    if (goals.includes('fat-loss')||bmiInfo.class==='overweight') tips.push('结合有氧+力量训练，每周5次');
    if (goals.includes('study')) tips.push('学习间隙做5分钟拉伸，缓解久坐疲劳');
    return tips;
  }

  function generateSleepAdvice(info) {
    const tips = [];
    if (['lt5','h5_6'].includes(info.sleepDuration)||info.sleepQuality==='poor') {
      tips.push('目标睡眠7-8小时，固定作息时间'); tips.push('睡前1小时远离电子屏幕');
    }
    if (info.bedtime==='late'||info.bedtime==='veryLate') tips.push('逐步提前入睡时间，避免熬夜');
    tips.push('保持卧室黑暗安静'); tips.push('建立睡前放松仪式');
    return tips;
  }

  function generateScheduleAdvice(info) {
    const tips = [];
    if (info.bedtime==='veryLate') tips.push('尽量在0点前入睡，保护生物钟');
    else if (info.bedtime==='early') tips.push('早睡早起的作息非常有利于学习记忆');
    tips.push('固定三餐时间，避免深夜进食'); tips.push('每小时起身活动5分钟');
    if (info.smoking!=='none') tips.push('建议戒烟，改善整体健康');
    return tips;
  }

  function generateTimeManagement(plan, learning) {
    const tips = [];
    if (plan) {
      const total = plan.courses.reduce((s,c)=>s+c.hours,0);
      const daily = Math.ceil(total / Math.max(plan.daysToExam, 1));
      tips.push(`总复习时间约 ${total} 小时，建议每日学习 ${daily} 小时`);
      tips.push(`距离考试 ${plan.daysToExam} 天，合理分配 ${plan.courseCount||plan.courses.length} 门课程`);
      plan.courses.forEach(c => tips.push(`${c.name}：建议投入 ${c.hours} 小时，可拆分为多个专注时段`));
    } else {
      tips.push('建议使用番茄工作法：25分钟专注 + 5分钟休息');
      tips.push('将大任务拆分为可完成的小块，降低拖延');
    }
    if (learning.procrastination==='often') tips.push('设定每日最小学习量，先完成再扩展');
    return tips;
  }

  function generateReviewStrategy(plan, learning) {
    const tips = ['优先复习薄弱科目和高权重内容','采用主动回忆法，而非反复阅读'];
    if (plan?.courses.length) tips.push('按课程难度与考试时间排序复习优先级');
    if (learning.examWorry==='very') tips.push('制定可执行的每日清单，减少焦虑感');
    if (learning.distraction==='often') tips.push('学习时使用专注模式，手机静音或远离');
    return tips;
  }

  function generateStressAdvice(learning) {
    const tips = [];
    if (learning.stress==='yes'||learning.examWorry==='very') {
      tips.push('每天安排15分钟放松活动（散步、冥想）'); tips.push('与同学或朋友交流，避免独自承受');
    } else tips.push('保持适度压力有助于效率，注意平衡');
    tips.push('保证睡眠，避免通宵复习'); tips.push('适度运动释放压力');
    return tips;
  }

  function generate7DayPlan(info, goals, learning, plan, healthDim, learnDim) {
    const days = [];
    const hasExam = plan && plan.courses.length > 0;
    const dailyStudy = hasExam ? Math.ceil(plan.courses.reduce((s,c)=>s+c.hours,0) / Math.max(plan.daysToExam,7)) : 3;

    const templates = [
      { title:'基础调整日', health:'记录饮食与睡眠，建立健康基线', study:'整理笔记，制定本周计划' },
      { title:'专注学习日', health:'增加30分钟运动', study:`专注学习 ${dailyStudy}h，使用番茄钟` },
      { title:'均衡推进日', health:'检查饮水与餐食均衡', study:'复习薄弱章节，做练习题' },
      { title:'体能恢复日', health:'户外步行或轻度有氧', study:'轻度复习 + 知识梳理' },
      { title:'深度攻坚日', health:'保证7-8小时睡眠', study:`高强度复习 ${dailyStudy+1}h` },
      { title:'模拟检验日', health:'减少咖啡因，早点休息', study:'自测模拟题，查漏补缺' },
      { title:'综合调整日', health:'全面回顾本周健康习惯', study:'总结回顾，调整下周策略' }
    ];

    templates.forEach((t, i) => {
      let health = t.health;
      let study = t.study;
      if (goals.includes('sleep') && i < 3) health += '；22:30前准备入睡';
      if (learnDim.fatigue.includes('较高') && i === 3) health = '优先午休20分钟，避免过度疲劳';
      if (hasExam && i >= 1 && i <= 5) {
        const ci = (i-1) % plan.courses.length;
        study += `；重点：${plan.courses[ci].name}`;
      }
      days.push({ day: i+1, title: t.title, health, study });
    });
    return days;
  }

  function generateStatusSummary(info, bmi, bmiInfo, score, learning) {
    const g = info.gender==='male'?'男性':'女性';
    const sleepMap = { lt5:'<5h', h5_6:'5-6h', h6_7:'6-7h', h7_8:'7-8h', gt8:'>8h' };
    return `您是一位 ${info.age} 岁${g}，BMI ${bmi}（${bmiInfo.category}），健康评分 ${score} 分。睡眠 ${sleepMap[info.sleepDuration]}，质量${info.sleepQuality==='good'?'良好':info.sleepQuality==='normal'?'一般':'较差'}。学习方面，${learning.fatigue==='often'?'疲劳感明显':learning.stress==='yes'?'压力较大':'整体状态尚可'}。`;
  }

  function generateRiskAnalysis(info, bmiInfo, examRisks, learning, riskLevel) {
    const risks = [];
    if (bmiInfo.class!=='normal') risks.push(`体重${bmiInfo.category}带来的慢性病风险`);
    examRisks?.filter(r=>r.level!=='low').forEach(r => risks.push(`${r.type}：${r.status}`));
    if (learning.fatigue==='often') risks.push('持续疲劳影响学习与免疫');
    if (learning.distraction==='often') risks.push('注意力分散导致学习效率下降');
    if (learning.stress==='yes') risks.push('心理压力需关注');
    if (!risks.length) risks.push('当前主要风险可控，保持良好习惯');
    risks.push(`综合风险等级：${getRiskLabel(riskLevel)}`);
    return risks;
  }

  // ===== UI 渲染 =====
  function renderRiskTag(level) {
    const cls = level==='high'?'high':level==='medium'?'medium':'low';
    return `<span class="risk-tag risk-${cls}"><span class="risk-dot"></span>${getRiskLabel(level)}</span>`;
  }

  function renderGauge(score, animate) {
    const cls = getScoreClass(score);
    const pct = score/100, angle = pct*180, rad = (angle-180)*Math.PI/180;
    const x = 80+60*Math.cos(rad), y = 80+60*Math.sin(rad);
    const largeArc = angle>90?1:0;
    const colors = { excellent:'#34C759', good:'#007AFF', fair:'#FF9500', poor:'#FF3B30' };
    return `<div class="gauge-container"><div class="gauge-label">健康评分</div>
      <svg class="gauge-svg" viewBox="0 0 160 90"><path d="M 20 80 A 60 60 0 0 1 140 80" fill="none" stroke="#E5E5EA" stroke-width="12" stroke-linecap="round"/>
      <path d="M 20 80 A 60 60 0 ${largeArc} 1 ${x} ${y}" fill="none" stroke="${colors[cls]}" stroke-width="12" stroke-linecap="round"/></svg>
      <div class="gauge-value ${cls}" data-target="${score}">${animate?0:score}</div><div class="gauge-sub">${getScoreLabel(score)}</div></div>`;
  }

  function renderBMIBar(bmi, bmiInfo) {
    const pct = bmiToPercent(bmi);
    const colors = { underweight:'#4DA3FF', normal:'#34C759', overweight:'#FF9500', obese:'#FF3B30' };
    return `<div class="bmi-container"><div class="bmi-header"><div><div style="font-size:0.82rem;color:var(--text-secondary)">BMI</div><div class="bmi-value">${bmi}</div></div>
      <span class="bmi-category" style="background:${colors[bmiInfo.class]}20;color:${colors[bmiInfo.class]}">${bmiInfo.category}</span></div>
      <div class="bmi-bar-track"><div class="bmi-bar-marker" style="left:0%" data-target="${pct}"></div></div>
      <div class="bmi-bar-labels"><span>偏瘦</span><span>正常</span><span>超重</span><span>肥胖</span></div></div>`;
  }

  function animateScore(container) {
    const el = container?.querySelector('.gauge-value[data-target]');
    if (!el) return;
    const target = parseInt(el.dataset.target, 10);
    const start = performance.now();
    (function tick(now) {
      const p = Math.min((now-start)/1200, 1);
      el.textContent = Math.round(target * (1-Math.pow(1-p, 3)));
      if (p < 1) requestAnimationFrame(tick); else el.textContent = target;
    })(start);
    const marker = container?.querySelector('.bmi-bar-marker[data-target]');
    if (marker) setTimeout(() => { marker.style.left = marker.dataset.target + '%'; }, 300);
  }

  function renderDualDimension(healthDim, learnDim) {
    return `<div class="dual-dimension">
      <div class="dimension-card health-dim"><h4>🏥 健康维度</h4>
        <ul><li><strong>身体状态：</strong>${healthDim.body}</li><li><strong>代谢风险：</strong>${healthDim.metabolic}</li><li><strong>生活方式风险：</strong>${healthDim.lifestyle}</li></ul></div>
      <div class="dimension-card learn-dim"><h4>📚 学习维度</h4>
        <ul><li><strong>专注力风险：</strong>${learnDim.focus}</li><li><strong>疲劳风险：</strong>${learnDim.fatigue}</li><li><strong>压力风险：</strong>${learnDim.stress}</li></ul></div>
    </div>`;
  }

  function renderAdviceModules(title, items) {
    return `<div class="advice-modules">${items.map(i=>`
      <div class="advice-module"><div class="advice-module-icon">${i.icon}</div><div class="advice-module-title">${i.title}</div><ul>${i.tips.map(t=>`<li>${t}</li>`).join('')}</ul></div>
    `).join('')}</div>`;
  }

  function render7DayPlan(days) {
    return `<div class="week-plan">${days.map(d=>`
      <div class="day-plan-card hover-card"><div class="day-plan-header"><span class="day-num">Day ${d.day}</span><span class="day-title">${d.title}</span></div>
      <p><strong>健康：</strong>${d.health}</p><p><strong>学习：</strong>${d.study}</p></div>
    `).join('')}</div>`;
  }

  function renderPreliminaryPreview(data) {
    return `<div class="ai-report mini-report"><div class="report-header"><div><h3>初步健康分析</h3></div>${renderRiskTag(data.riskLevel)}</div>
      <div class="report-body"><div class="report-score-hero">${renderGauge(data.score,true)}${renderBMIBar(data.bmi,data.bmiInfo)}</div>
      <p class="report-text">${data.summary}</p></div></div>`;
  }

  function renderFullReport(data) {
    const now = new Date().toLocaleString('zh-CN');
    return `<div class="ai-report">
      <div class="report-header"><div><h3>完整 AI 综合分析报告</h3><div class="report-meta">${now} · HealthPilot AI 融合引擎</div></div>${renderRiskTag(data.riskLevel)}</div>
      <div class="report-body">
        <div class="report-level"><span class="level-label">① 健康评分</span>
          <div class="report-score-hero">${renderGauge(data.score,true)}${renderBMIBar(data.bmi,data.bmiInfo)}</div></div>
        <div class="report-level"><span class="level-label">② 风险等级</span><div class="risk-display">${renderRiskTag(data.riskLevel)}</div></div>
        <div class="report-level"><span class="level-label">③ 双维度分析</span>${renderDualDimension(data.healthDim, data.learnDim)}</div>
        <div class="report-level"><span class="level-label">④ AI 综合报告</span>
          <div class="report-block"><div class="report-block-header status">当前状态总结</div><div class="report-block-body"><p>${data.statusSummary}</p></div></div>
          <div class="report-block"><div class="report-block-header risk">主要风险分析</div><div class="report-block-body"><ul>${data.risks.map(r=>`<li>${r}</li>`).join('')}</ul></div></div>
          <div class="report-block"><div class="report-block-header action">健康建议</div><div class="report-block-body">
            ${renderAdviceModules('', [{icon:'🥗',title:'饮食',tips:data.dietAdvice},{icon:'🏃',title:'运动',tips:data.exerciseAdvice},{icon:'😴',title:'睡眠',tips:data.sleepAdvice},{icon:'⏰',title:'作息',tips:data.scheduleAdvice}])}
          </div></div>
          <div class="report-block"><div class="report-block-header learn">学习优化建议</div><div class="report-block-body">
            ${renderAdviceModules('', [{icon:'📅',title:'时间管理',tips:data.timeAdvice},{icon:'📖',title:'复习策略',tips:data.reviewAdvice},{icon:'🧘',title:'压力调节',tips:data.stressAdvice}])}
          </div></div>
          <div class="report-block"><div class="report-block-header plan">未来 7 天行动计划</div><div class="report-block-body">${render7DayPlan(data.weekPlan)}</div></div>
        </div>
      </div></div>`;
  }

  // ===== 事件处理 =====
  function handleGeneratePreliminary() {
    const info = validateHealthInfo();
    if (!info) return;
    state.healthInfo = info;
    const btn = $('#generatePreliminaryBtn');
    simulateLoading(btn, () => {
      const bmi = calcBMI(info.weight, info.height);
      const bmiInfo = classifyBMI(bmi);
      const score = calcHealthScore(info, null, null);
      const riskLevel = getRiskLevel(score, [], null);
      const summary = generateStatusSummary(info, bmi, bmiInfo, score, { fatigue:'never', stress:'no' });
      state.preliminaryReport = { bmi, bmiInfo, score, riskLevel, summary };
      const container = $('#preliminaryPreview');
      container.innerHTML = renderPreliminaryPreview(state.preliminaryReport);
      container.classList.remove('hidden');
      animateScore(container);
      $('#step1NextBtn').classList.remove('hidden');
      unlockStep(2);
      showToast('初步健康分析已生成');
    }, 1800, 'AI 正在分析基础健康数据...');
  }

  function handleStep2Next() {
    state.goals = getGoals();
    unlockStep(3);
    goToStep(3);
    const s = $('#step2Status');
    if (s) s.textContent = state.goals.length ? '已选'+state.goals.length+'项' : '已跳过';
  }

  function handleStep3Next() {
    state.learningInfo = collectLearningInfo();
    state.examPlan = collectExamPlan();
    unlockStep(4);
    goToStep(4);
  }

  function handleStep4Next() {
    state.examData = collectExamData();
    unlockStep(5);
    goToStep(5);
  }

  function handleGenerateFullReport() {
    if (!state.healthInfo) { showToast('请先完成基础健康信息'); goToStep(1); return; }
    if (!state.learningInfo) state.learningInfo = collectLearningInfo();
    if (!state.goals.length) state.goals = getGoals();
    if (!state.examData) state.examData = collectExamData();
    if (!state.examPlan) state.examPlan = collectExamPlan();

    const btn = $('#generateFullReportBtn');
    simulateLoading(btn, () => {
      const info = state.healthInfo;
      const learning = state.learningInfo;
      const goals = state.goals;
      const examData = state.examData;
      const plan = state.examPlan;
      const bmi = calcBMI(info.weight, info.height);
      const bmiInfo = classifyBMI(bmi);
      const examRisks = examData ? analyzeExamMetrics(examData) : [];
      const score = calcHealthScore(info, examData, learning);
      const riskLevel = getRiskLevel(score, examRisks, learning);
      const healthDim = analyzeHealthDimension(info, bmiInfo, examRisks);
      const learnDim = analyzeLearningDimension(learning);

      const report = {
        bmi, bmiInfo, score, riskLevel, healthDim, learnDim,
        statusSummary: generateStatusSummary(info, bmi, bmiInfo, score, learning),
        risks: generateRiskAnalysis(info, bmiInfo, examRisks, learning, riskLevel),
        dietAdvice: generateDietAdvice(info, bmiInfo, goals),
        exerciseAdvice: generateExerciseAdvice(info, bmiInfo, goals),
        sleepAdvice: generateSleepAdvice(info),
        scheduleAdvice: generateScheduleAdvice(info),
        timeAdvice: generateTimeManagement(plan, learning),
        reviewAdvice: generateReviewStrategy(plan, learning),
        stressAdvice: generateStressAdvice(learning),
        weekPlan: generate7DayPlan(info, goals, learning, plan, healthDim, learnDim)
      };

      state.fullReport = report;
      const container = $('#fullReport');
      container.innerHTML = renderFullReport(report);
      container.classList.remove('hidden');
      $('#finalCta').style.display = 'none';
      const st = $('#step5Status');
      if (st) st.textContent = '已完成';
      animateScore(container);
      showToast('完整 AI 分析报告已生成');
    }, 2400, 'AI 正在整合健康 × 学习数据，生成综合报告...');
  }

})();
