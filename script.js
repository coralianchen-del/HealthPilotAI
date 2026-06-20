/**
 * HealthPilot AI - 智能健康管理规则引擎
 * 《人工智能基础》课程期末作品
 */

(function () {
  'use strict';

  // ===== 全局状态 =====
  const state = {
    healthInfo: null,
    goals: [],
    preliminaryReport: null,
    examData: null,
    examAnalysis: null,
    medicalAdvice: null
  };

  // ===== DOM 元素 =====
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ===== 初始化 =====
  document.addEventListener('DOMContentLoaded', init);

  function init() {
    showLoadingOverlay();
    bindEvents();
    initScrollReveal();
    initNavToggle();
  }

  function showLoadingOverlay() {
    setTimeout(() => {
      $('#loading-overlay').classList.add('hidden');
    }, 1500);
  }

  function bindEvents() {
    $('#heroStartBtn').addEventListener('click', () => scrollTo('#module-info'));
    $('#generateReportBtn').addEventListener('click', handleGenerateReport);
    $('#analyzeExamBtn').addEventListener('click', handleAnalyzeExam);
    $('#generateFinalBtn').addEventListener('click', handleGenerateFinal);
    $('#uploadReportBtn').addEventListener('click', handleUploadReport);
    $('#modalClose').addEventListener('click', closeModal);
    $('#modalBackdrop').addEventListener('click', closeModal);

    $$('.nav-links a').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const target = link.getAttribute('href');
        scrollTo(target);
        $$('.nav-links')[0]?.classList.remove('open');
      });
    });
  }

  function initNavToggle() {
    const toggle = $('#navToggle');
    const links = $$('.nav-links')[0];
    if (toggle && links) {
      toggle.addEventListener('click', () => links.classList.toggle('open'));
    }
  }

  function initScrollReveal() {
    const sections = $$('.module-section');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) entry.target.classList.add('visible');
        });
      },
      { threshold: 0.1 }
    );
    sections.forEach(s => {
      s.classList.add('reveal');
      observer.observe(s);
    });
  }

  function scrollTo(selector) {
    const el = $(selector);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ===== 工具函数 =====
  function getRadioValue(name) {
    const checked = document.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : null;
  }

  function getSelectedGoals() {
    return Array.from(document.querySelectorAll('input[name="goal"]:checked')).map(el => el.value);
  }

  function showToast(msg) {
    const toast = $('#toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.classList.add('hidden'), 400);
    }, 3000);
  }

  function showModal(title, content) {
    $('#modalBody').innerHTML = `
      <h3 class="modal-title">${title}</h3>
      <p class="modal-text">${content}</p>
    `;
    $('#modal').classList.remove('hidden');
  }

  function closeModal() {
    $('#modal').classList.add('hidden');
  }

  function simulateLoading(btn, callback, duration = 1800) {
    btn.classList.add('btn-loading');
    btn.disabled = true;
    const originalText = btn.innerHTML;
    btn.dataset.original = originalText;

    setTimeout(() => {
      callback();
      btn.classList.remove('btn-loading');
      btn.disabled = false;
      btn.innerHTML = btn.dataset.original;
    }, duration);
  }

  function validateHealthInfo() {
    const age = parseInt($('#age').value, 10);
    const height = parseFloat($('#height').value);
    const weight = parseFloat($('#weight').value);

    if (!age || age < 1 || age > 120) {
      showToast('请输入有效的年龄（1-120）');
      return null;
    }
    if (!height || height < 50 || height > 250) {
      showToast('请输入有效的身高（50-250 cm）');
      return null;
    }
    if (!weight || weight < 20 || weight > 300) {
      showToast('请输入有效的体重（20-300 kg）');
      return null;
    }

    return {
      age,
      gender: getRadioValue('gender'),
      height,
      weight,
      smoking: getRadioValue('smoking'),
      drinking: getRadioValue('drinking'),
      exercise: getRadioValue('exercise'),
      sleep: getRadioValue('sleep'),
      diseases: ($('#diseases').value || '').trim()
    };
  }

  function collectExamData() {
    const fields = ['systolic', 'diastolic', 'glucose', 'cholesterol', 'triglyceride', 'alt', 'ast'];
    const data = {};
    let hasAny = false;

    fields.forEach(f => {
      const val = parseFloat($('#' + f).value);
      if (!isNaN(val) && val > 0) {
        data[f] = val;
        hasAny = true;
      }
    });

    return hasAny ? data : null;
  }

  // ===== BMI 计算 =====
  function calcBMI(weight, heightCm) {
    const h = heightCm / 100;
    return Math.round((weight / (h * h)) * 10) / 10;
  }

  function classifyBMI(bmi) {
    if (bmi < 18.5) return { category: '偏瘦', class: 'underweight', risk: 'medium' };
    if (bmi < 24) return { category: '正常', class: 'normal', risk: 'low' };
    if (bmi < 28) return { category: '超重', class: 'overweight', risk: 'medium' };
    return { category: '肥胖', class: 'obese', risk: 'high' };
  }

  function bmiToPercent(bmi) {
    const min = 15, max = 35;
    const pct = ((bmi - min) / (max - min)) * 100;
    return Math.max(2, Math.min(98, pct));
  }

  // ===== 健康评分规则引擎 =====
  function calcHealthScore(info, examData) {
    let score = 100;
    const bmi = calcBMI(info.weight, info.height);
    const bmiInfo = classifyBMI(bmi);

    if (bmiInfo.class === 'underweight') score -= 8;
    else if (bmiInfo.class === 'overweight') score -= 12;
    else if (bmiInfo.class === 'obese') score -= 20;

    const lifestylePenalties = {
      smoking: { none: 0, occasional: 10, frequent: 20 },
      drinking: { none: 0, occasional: 5, frequent: 12 },
      exercise: { none: 15, light: 5, active: 0 },
      sleep: { short: 12, normal: 0, long: 5 }
    };

    score -= lifestylePenalties.smoking[info.smoking] || 0;
    score -= lifestylePenalties.drinking[info.drinking] || 0;
    score -= lifestylePenalties.exercise[info.exercise] || 0;
    score -= lifestylePenalties.sleep[info.sleep] || 0;

    if (info.diseases) {
      const diseaseKeywords = ['高血压', '糖尿病', '心脏', '癌', '肝', '肾', '中风', '冠心病'];
      const lower = info.diseases.toLowerCase();
      diseaseKeywords.forEach(kw => {
        if (info.diseases.includes(kw)) score -= 8;
      });
    }

    if (info.age > 60) score -= 5;
    else if (info.age > 45) score -= 3;

    if (examData) {
      const examRisks = analyzeExamMetrics(examData);
      examRisks.forEach(r => {
        if (r.level === 'high') score -= 10;
        else if (r.level === 'medium') score -= 5;
      });
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  function getScoreClass(score) {
    if (score >= 85) return 'excellent';
    if (score >= 70) return 'good';
    if (score >= 55) return 'fair';
    return 'poor';
  }

  function getScoreLabel(score) {
    if (score >= 85) return '优秀';
    if (score >= 70) return '良好';
    if (score >= 55) return '一般';
    return '需改善';
  }

  function getRiskLevel(score, examRisks) {
    let highCount = 0, mediumCount = 0;
    if (examRisks) {
      examRisks.forEach(r => {
        if (r.level === 'high') highCount++;
        else if (r.level === 'medium') mediumCount++;
      });
    }

    if (score < 55 || highCount >= 2) return 'high';
    if (score < 70 || highCount >= 1 || mediumCount >= 2) return 'medium';
    return 'low';
  }

  function getRiskLabel(level) {
    const map = { low: '低风险', medium: '中风险', high: '高风险' };
    return map[level] || '未知';
  }

  // ===== 体检指标分析规则引擎 =====
  function analyzeExamMetrics(data) {
    const results = [];

    if (data.systolic !== undefined && data.diastolic !== undefined) {
      const sys = data.systolic, dia = data.diastolic;
      let level, status, explanation, causes, reminder;

      if (sys >= 180 || dia >= 110) {
        level = 'high'; status = '高血压3级（危急）';
      } else if (sys >= 160 || dia >= 100) {
        level = 'high'; status = '高血压2级';
      } else if (sys >= 140 || dia >= 90) {
        level = 'high'; status = '高血压1级';
      } else if (sys >= 130 || dia >= 85) {
        level = 'medium'; status = '正常高值';
      } else if (sys < 90 || dia < 60) {
        level = 'medium'; status = '血压偏低';
      } else {
        level = 'low'; status = '血压正常';
      }

      explanation = `您的血压为 ${sys}/${dia} mmHg，评估结果：${status}。`;
      causes = level === 'low'
        ? '血压处于理想范围，可能与良好的生活习惯有关。'
        : '可能与高盐饮食、缺乏运动、精神压力、遗传因素或肥胖有关。';
      reminder = level === 'high'
        ? '建议尽快就医，在医生指导下进行血压管理。'
        : level === 'medium'
          ? '建议定期监测血压，调整生活方式。'
          : '请继续保持健康的生活方式。';

      results.push({ type: '血压', level, status, explanation, causes, reminder, value: `${sys}/${dia} mmHg` });
    }

    if (data.glucose !== undefined) {
      const g = data.glucose;
      let level, status;

      if (g >= 7.0) { level = 'high'; status = '空腹血糖偏高（可能达到糖尿病诊断标准）'; }
      else if (g >= 6.1) { level = 'medium'; status = '空腹血糖受损（糖尿病前期）'; }
      else if (g < 3.9) { level = 'medium'; status = '空腹血糖偏低'; }
      else { level = 'low'; status = '空腹血糖正常'; }

      results.push({
        type: '血糖',
        level,
        status,
        explanation: `您的空腹血糖为 ${g} mmol/L，评估结果：${status}。`,
        causes: level === 'low'
          ? '血糖正常，说明当前糖代谢状况良好。'
          : '可能与饮食不当、缺乏运动、肥胖、遗传因素或胰岛素抵抗有关。',
        reminder: level === 'high'
          ? '建议尽快前往内分泌科就诊，进行进一步检查。'
          : level === 'medium'
            ? '建议控制碳水摄入，增加运动，3-6个月后复查。'
            : '请保持均衡饮食和规律运动。',
        value: `${g} mmol/L`
      });
    }

    if (data.cholesterol !== undefined || data.triglyceride !== undefined) {
      let level = 'low';
      const issues = [];

      if (data.cholesterol !== undefined) {
        if (data.cholesterol >= 6.2) { level = 'high'; issues.push('总胆固醇升高'); }
        else if (data.cholesterol >= 5.2) { if (level !== 'high') level = 'medium'; issues.push('总胆固醇边缘升高'); }
      }

      if (data.triglyceride !== undefined) {
        if (data.triglyceride >= 2.3) { level = 'high'; issues.push('甘油三酯升高'); }
        else if (data.triglyceride >= 1.7) { if (level !== 'high') level = 'medium'; issues.push('甘油三酯边缘升高'); }
      }

      const status = issues.length ? issues.join('、') : '血脂正常';
      const tcStr = data.cholesterol !== undefined ? `总胆固醇 ${data.cholesterol} mmol/L` : '';
      const tgStr = data.triglyceride !== undefined ? `甘油三酯 ${data.triglyceride} mmol/L` : '';

      results.push({
        type: '血脂',
        level: issues.length ? level : 'low',
        status,
        explanation: `您的血脂指标：${[tcStr, tgStr].filter(Boolean).join('，')}。评估结果：${status}。`,
        causes: issues.length
          ? '可能与高脂饮食、缺乏运动、肥胖、饮酒或代谢异常有关。'
          : '血脂处于理想范围。',
        reminder: level === 'high'
          ? '建议在医生指导下进行调脂治疗，并改善饮食结构。'
          : level === 'medium'
            ? '建议减少油脂摄入，增加有氧运动，6个月后复查。'
            : '请继续保持低脂饮食和规律运动。',
        value: [tcStr, tgStr].filter(Boolean).join('，')
      });
    }

    if (data.alt !== undefined || data.ast !== undefined) {
      let level = 'low';
      const issues = [];
      const altHigh = data.alt !== undefined && data.alt > 40;
      const astHigh = data.ast !== undefined && data.ast > 40;
      const altVeryHigh = data.alt !== undefined && data.alt > 120;
      const astVeryHigh = data.ast !== undefined && data.ast > 120;

      if (altVeryHigh || astVeryHigh) { level = 'high'; issues.push('肝酶明显升高'); }
      else if (altHigh || astHigh) { level = 'medium'; issues.push('肝酶轻度升高'); }

      const status = issues.length ? issues.join('、') : '肝功能正常';
      const altStr = data.alt !== undefined ? `ALT ${data.alt} U/L` : '';
      const astStr = data.ast !== undefined ? `AST ${data.ast} U/L` : '';

      results.push({
        type: '肝功能',
        level: issues.length ? level : 'low',
        status,
        explanation: `您的肝功能指标：${[altStr, astStr].filter(Boolean).join('，')}。评估结果：${status}。`,
        causes: issues.length
          ? '可能与脂肪肝、饮酒、药物影响、病毒感染或肥胖有关。'
          : '肝功能指标处于正常范围。',
        reminder: level === 'high'
          ? '建议尽快前往消化内科或肝病专科就诊。'
          : level === 'medium'
            ? '建议减少饮酒，控制体重，避免使用肝毒性药物，1-3个月后复查。'
            : '请继续保持良好的生活习惯，避免过度饮酒。',
        value: [altStr, astStr].filter(Boolean).join('，')
      });
    }

    return results;
  }

  // ===== 文本生成规则引擎 =====
  function generateHealthStatus(info, bmi, bmiInfo, score) {
    const genderText = info.gender === 'male' ? '男性' : '女性';
    let text = `根据您填写的信息，您是一位 ${info.age} 岁的${genderText}，身高 ${info.height} cm，体重 ${info.weight} kg，BMI 为 ${bmi}（${bmiInfo.category}）。`;

    const lifestyle = [];
    const smokingMap = { none: '不吸烟', occasional: '偶尔吸烟', frequent: '经常吸烟' };
    const drinkingMap = { none: '不饮酒', occasional: '偶尔饮酒', frequent: '经常饮酒' };
    const exerciseMap = { none: '几乎不运动', light: '每周运动1-2次', active: '每周运动3次以上' };
    const sleepMap = { short: '睡眠少于6小时', normal: '睡眠6-8小时', long: '睡眠超过8小时' };

    lifestyle.push(smokingMap[info.smoking]);
    lifestyle.push(drinkingMap[info.drinking]);
    lifestyle.push(exerciseMap[info.exercise]);
    lifestyle.push(sleepMap[info.sleep]);

    text += `您的生活习惯：${lifestyle.join('、')}。`;
    if (info.diseases) text += `既往疾病：${info.diseases}。`;
    text += `综合评估健康评分为 ${score} 分（${getScoreLabel(score)}）。`;

    return text;
  }

  function generateMainProblems(info, bmiInfo) {
    const problems = [];

    if (bmiInfo.class === 'obese') problems.push('体重超标（肥胖），增加多种慢性病风险');
    else if (bmiInfo.class === 'overweight') problems.push('体重超重，需要关注体重管理');
    else if (bmiInfo.class === 'underweight') problems.push('体重偏轻，可能存在营养不足');

    if (info.smoking === 'frequent') problems.push('长期吸烟，显著增加呼吸系统和心血管疾病风险');
    else if (info.smoking === 'occasional') problems.push('存在吸烟行为，建议逐步戒烟');

    if (info.drinking === 'frequent') problems.push('频繁饮酒，可能影响肝脏和代谢健康');
    if (info.exercise === 'none') problems.push('缺乏运动，体能和代谢功能可能下降');
    if (info.sleep === 'short') problems.push('睡眠不足，可能影响免疫力和代谢调节');

    if (info.diseases) {
      if (info.diseases.includes('高血压')) problems.push('有高血压病史，需持续监测和管理');
      if (info.diseases.includes('糖尿病')) problems.push('有糖尿病病史，需严格控制血糖');
      if (info.diseases.includes('脂肪')) problems.push('有脂肪肝等肝脏问题，需关注肝功能');
    }

    return problems.length ? problems : ['目前未发现明显健康问题，请继续保持良好习惯'];
  }

  function generatePotentialRisks(info, bmiInfo, riskLevel) {
    const risks = [];

    if (bmiInfo.class === 'obese' || bmiInfo.class === 'overweight') {
      risks.push('心血管疾病风险增加');
      risks.push('2型糖尿病风险增加');
    }
    if (info.smoking !== 'none') risks.push('呼吸系统疾病和肺癌风险');
    if (info.drinking === 'frequent') risks.push('肝脏损伤和代谢综合征风险');
    if (info.exercise === 'none') risks.push('肌肉萎缩和骨质疏松风险');
    if (info.sleep === 'short') risks.push('免疫力下降和认知功能影响');
    if (info.age > 50) risks.push('年龄相关的慢性病风险需关注');

    if (riskLevel === 'high') risks.push('综合风险等级较高，建议积极干预');
    else if (riskLevel === 'medium') risks.push('存在一定健康风险，建议定期监测');

    return risks.length ? risks : ['当前潜在风险较低，保持良好生活方式即可'];
  }

  function generateGoalAnalysis(goals, info, bmiInfo) {
    if (!goals.length) return '您尚未选择健康目标。建议根据自身情况选择1-3个重点目标，以便获得更精准的管理建议。';

    const goalNames = {
      'fat-loss': '减脂', muscle: '增肌', sleep: '改善睡眠',
      bp: '控制血压', sugar: '控制血糖', lipid: '控制血脂',
      maintain: '保持健康', other: '其他'
    };

    const selected = goals.map(g => goalNames[g] || g).join('、');
    let analysis = `您选择的健康目标：${selected}。`;

    const matches = [];
    const conflicts = [];

    if (goals.includes('fat-loss')) {
      if (bmiInfo.class === 'overweight' || bmiInfo.class === 'obese') matches.push('减脂目标与当前BMI状况高度匹配');
      else if (bmiInfo.class === 'normal') conflicts.push('当前BMI正常，减脂需适度进行');
      else conflicts.push('当前体重偏轻，不建议过度减脂');
    }

    if (goals.includes('muscle') && bmiInfo.class === 'obese') {
      conflicts.push('增肌与减脂可并行，但需优先控制体脂');
    }

    if (goals.includes('sleep') && info.sleep === 'short') {
      matches.push('改善睡眠目标与当前睡眠状况高度匹配');
    }

    if (goals.includes('bp') && (info.diseases.includes('高血压') || info.smoking !== 'none')) {
      matches.push('控制血压目标非常必要');
    }

    if (goals.includes('sugar') && info.diseases.includes('糖尿病')) {
      matches.push('控制血糖目标与既往病史一致');
    }

    if (matches.length) analysis += ' 匹配分析：' + matches.join('；') + '。';
    if (conflicts.length) analysis += ' 注意事项：' + conflicts.join('；') + '。';

    return analysis;
  }

  function generateDietAdvice(info, bmiInfo, goals) {
    const tips = [];

    if (bmiInfo.class === 'obese' || bmiInfo.class === 'overweight' || goals.includes('fat-loss')) {
      tips.push('控制总热量摄入，每日减少300-500千卡');
      tips.push('增加蔬菜和优质蛋白比例，减少精制碳水和油炸食品');
    } else if (bmiInfo.class === 'underweight') {
      tips.push('适当增加优质蛋白和健康脂肪摄入');
      tips.push('少食多餐，保证营养均衡');
    } else {
      tips.push('保持均衡饮食，每日摄入多种蔬菜水果');
    }

    if (goals.includes('bp') || info.diseases.includes('高血压')) {
      tips.push('低盐饮食，每日钠摄入不超过5克');
    }
    if (goals.includes('sugar') || info.diseases.includes('糖尿病')) {
      tips.push('控制碳水化合物摄入，选择低GI食物，避免含糖饮料');
    }
    if (goals.includes('lipid')) {
      tips.push('减少饱和脂肪和反式脂肪，增加Omega-3摄入');
    }
    if (info.drinking === 'frequent') {
      tips.push('减少或戒除饮酒，避免空腹饮酒');
    }

    tips.push('每日饮水1500-2000ml，避免含糖饮料');
    tips.push('规律进餐，避免暴饮暴食');

    return tips;
  }

  function generateExerciseAdvice(info, bmiInfo, goals) {
    const tips = [];

    if (info.exercise === 'none') {
      tips.push('建议从低强度运动开始，如每天步行30分钟');
    } else if (info.exercise === 'light') {
      tips.push('当前运动量偏少，建议逐步增加到每周150分钟中等强度运动');
    } else {
      tips.push('运动习惯良好，请继续保持并注意运动安全');
    }

    if (goals.includes('fat-loss') || bmiInfo.class === 'overweight' || bmiInfo.class === 'obese') {
      tips.push('结合有氧运动（快走、游泳、骑车）和力量训练');
      tips.push('每周至少5天、每次30-45分钟中等强度运动');
    }
    if (goals.includes('muscle')) {
      tips.push('每周2-3次力量训练，针对主要肌群');
      tips.push('保证充足蛋白质摄入以支持肌肉合成');
    }
    if (goals.includes('bp')) {
      tips.push('推荐有氧运动，如快走、太极拳，避免憋气用力');
    }
    if (info.age > 60) {
      tips.push('选择低冲击运动，注意热身和关节保护');
    }

    return tips;
  }

  function generateSleepAdvice(info, goals) {
    const tips = [];

    if (info.sleep === 'short' || goals.includes('sleep')) {
      tips.push('目标睡眠时长：7-8小时，尽量固定作息时间');
      tips.push('睡前1小时避免使用电子屏幕');
      tips.push('保持卧室黑暗、安静、凉爽');
      tips.push('避免睡前大量进食、饮酒或摄入咖啡因');
    } else if (info.sleep === 'long') {
      tips.push('睡眠时间偏长，如白天仍感疲劳，建议排查睡眠质量问题');
    } else {
      tips.push('睡眠时长良好，请保持规律作息');
    }

    tips.push('建立睡前放松仪式，如阅读或冥想');
    return tips;
  }

  function generateLifestyleAdvice(info) {
    const tips = [];

    if (info.smoking !== 'none') {
      tips.push('强烈建议戒烟，可寻求专业戒烟门诊帮助');
      tips.push('避免二手烟环境');
    }
    if (info.drinking !== 'none') {
      tips.push('限制饮酒量，男性每日不超过25g酒精，女性不超过15g');
    }
    tips.push('定期体检，建立个人健康档案');
    tips.push('学会压力管理，保持积极心态');
    tips.push('避免久坐，每小时起身活动5分钟');

    return tips;
  }

  // ===== 就医建议规则引擎 =====
  function generateMedicalAdvice(score, riskLevel, examRisks, info) {
    let level = riskLevel;
    let title, desc, icon;

    if (examRisks) {
      const highRisks = examRisks.filter(r => r.level === 'high');
      if (highRisks.length >= 1) level = 'high';
      else if (examRisks.filter(r => r.level === 'medium').length >= 2) level = 'medium';
    }

    if (info.diseases && (info.diseases.includes('癌') || info.diseases.includes('心'))) {
      if (level === 'low') level = 'medium';
    }

    if (level === 'high') {
      icon = '🏥';
      title = '建议尽快前往医院进一步检查';
      desc = '您的健康评估显示存在较高风险因素或异常指标。建议尽快前往正规医疗机构进行专业检查和诊断，在医生指导下制定治疗方案。请勿延误就医。';
    } else if (level === 'medium') {
      icon = '📋';
      title = '建议定期复查';
      desc = '您的健康评估显示存在一定风险因素。建议每3-6个月进行一次健康复查，持续监测相关指标变化，并根据情况调整生活方式。如有不适请及时就医。';
    } else {
      icon = '✅';
      title = '目前无需特殊处理';
      desc = '您的健康评估结果整体良好。建议继续保持当前的健康生活方式，每年进行一次常规体检，关注身体变化。';
    }

    return { level, icon, title, desc };
  }

  // ===== 最终报告生成 =====
  function generateHealthProfile(info, bmiInfo, score) {
    const tags = [];
    tags.push(info.gender === 'male' ? '男性' : '女性');
    tags.push(`${info.age}岁`);
    tags.push(`BMI ${bmiInfo.category}`);

    const exerciseMap = { none: '缺乏运动', light: '轻度运动', active: '积极运动' };
    tags.push(exerciseMap[info.exercise]);

    if (score >= 85) tags.push('健康状态优秀');
    else if (score >= 70) tags.push('健康状态良好');
    else tags.push('需要改善');

    return tags;
  }

  function generateRiskProfile(examRisks, riskLevel, info) {
    const tags = [];
    tags.push(getRiskLabel(riskLevel));

    if (examRisks) {
      examRisks.forEach(r => {
        if (r.level !== 'low') tags.push(`${r.type}${r.level === 'high' ? '高风险' : '需关注'}`);
      });
    }

    if (info.smoking === 'frequent') tags.push('吸烟风险');
    if (info.exercise === 'none') tags.push('运动不足');

    return tags.length ? tags : ['整体风险可控'];
  }

  function generatePriorityTasks(info, goals, bmiInfo, examRisks) {
    const tasks = [];

    if (bmiInfo.class === 'obese' || bmiInfo.class === 'overweight') {
      tasks.push('制定并执行体重管理计划，目标每月减重1-2kg');
    }
    if (info.smoking !== 'none') tasks.push('启动戒烟计划，必要时寻求专业帮助');
    if (info.exercise === 'none') tasks.push('本周内开始每天30分钟步行或其他低强度运动');
    if (info.sleep === 'short') tasks.push('调整作息，确保每晚7-8小时睡眠');
    if (goals.includes('bp')) tasks.push('每日监测并记录血压变化');
    if (goals.includes('sugar')) tasks.push('控制碳水摄入，定期监测血糖');

    if (examRisks) {
      examRisks.filter(r => r.level === 'high').forEach(r => {
        tasks.push(`针对${r.type}异常，尽快就医并遵医嘱复查`);
      });
    }

    if (!tasks.length) tasks.push('保持当前良好习惯，定期体检');

    return tasks.slice(0, 6);
  }

  function generateFollowUpAdvice(examRisks, riskLevel) {
    const tips = [];

    if (riskLevel === 'high') {
      tips.push('建议1个月内前往医院进行专项复查');
    } else if (riskLevel === 'medium') {
      tips.push('建议3-6个月后复查相关指标');
    } else {
      tips.push('建议每年进行一次全面体检');
    }

    if (examRisks) {
      examRisks.forEach(r => {
        if (r.level === 'high') tips.push(`${r.type}：需尽快复查`);
        else if (r.level === 'medium') tips.push(`${r.type}：3-6个月后复查`);
      });
    }

    tips.push('保存历次体检报告，便于对比趋势变化');
    return tips;
  }

  function generateFinalSummary(info, score, riskLevel, goals) {
    const goalText = goals.length
      ? `您的健康目标聚焦于${goals.map(g => ({ 'fat-loss': '减脂', muscle: '增肌', sleep: '改善睡眠', bp: '控制血压', sugar: '控制血糖', lipid: '控制血脂', maintain: '保持健康', other: '其他' }[g])).join('、')}。`
      : '';

    let summary = `HealthPilot AI 综合分析了您的基础信息、生活习惯${state.examData ? '、体检指标' : ''}等数据，最终健康评分为 ${score} 分，综合风险等级为${getRiskLabel(riskLevel)}。${goalText}`;

    if (riskLevel === 'high') {
      summary += '建议您高度重视当前健康风险，积极采取干预措施并寻求专业医疗帮助。';
    } else if (riskLevel === 'medium') {
      summary += '建议您关注已识别的风险因素，通过生活方式调整和定期监测来改善健康状况。';
    } else {
      summary += '您的整体健康状况良好，请继续保持并定期关注健康变化。';
    }

    summary += ' 本报告由 AI 规则引擎生成，仅供参考，不能替代专业医疗诊断。';

    return summary;
  }

  // ===== UI 渲染 =====
  function renderGauge(score) {
    const cls = getScoreClass(score);
    const pct = score / 100;
    const angle = pct * 180;
    const rad = (angle - 180) * Math.PI / 180;
    const x = 80 + 60 * Math.cos(rad);
    const y = 80 + 60 * Math.sin(rad);
    const largeArc = angle > 90 ? 1 : 0;

    const colorMap = { excellent: '#34C759', good: '#007AFF', fair: '#FF9500', poor: '#FF3B30' };

    return `
      <div class="gauge-container">
        <div class="gauge-label">健康评分</div>
        <svg class="gauge-svg" viewBox="0 0 160 90">
          <path d="M 20 80 A 60 60 0 0 1 140 80" fill="none" stroke="#E5E5EA" stroke-width="12" stroke-linecap="round"/>
          <path d="M 20 80 A 60 60 0 ${largeArc} 1 ${x} ${y}" fill="none" stroke="${colorMap[cls]}" stroke-width="12" stroke-linecap="round"/>
        </svg>
        <div class="gauge-value ${cls}">${score}</div>
        <div style="color:var(--text-secondary);font-size:0.85rem;margin-top:4px">${getScoreLabel(score)}</div>
      </div>
    `;
  }

  function renderBMIBar(bmi, bmiInfo) {
    const pct = bmiToPercent(bmi);
    const colorMap = { underweight: '#4DA3FF', normal: '#34C759', overweight: '#FF9500', obese: '#FF3B30' };

    return `
      <div class="bmi-container">
        <div class="bmi-header">
          <div>
            <div style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:4px">BMI 指数</div>
            <div class="bmi-value">${bmi}</div>
          </div>
          <span class="bmi-category" style="background:${colorMap[bmiInfo.class]}20;color:${colorMap[bmiInfo.class]}">${bmiInfo.category}</span>
        </div>
        <div class="bmi-bar-track">
          <div class="bmi-bar-marker" style="left:${pct}%"></div>
        </div>
        <div class="bmi-bar-labels">
          <span>偏瘦</span><span>正常</span><span>超重</span><span>肥胖</span>
        </div>
      </div>
    `;
  }

  function renderRiskTag(level) {
    return `<span class="risk-tag risk-${level === 'high' ? 'high' : level === 'medium' ? 'medium' : 'low'}">
      <span class="risk-dot"></span>${getRiskLabel(level)}
    </span>`;
  }

  function renderReportSection(title, content, isList) {
    const body = isList
      ? `<ul>${content.map(item => `<li>${item}</li>`).join('')}</ul>`
      : `<p>${content}</p>`;

    return `
      <div class="report-section">
        <div class="report-section-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
          ${title}
        </div>
        <div class="report-text">${body}</div>
      </div>
    `;
  }

  function renderPreliminaryReport(data) {
    const container = $('#preliminaryReport');
    const now = new Date().toLocaleString('zh-CN');

    container.innerHTML = `
      <div class="ai-report">
        <div class="report-header">
          <div>
            <h3>🤖 AI 健康评估报告</h3>
            <div class="report-meta">生成时间：${now} · HealthPilot AI 规则引擎</div>
          </div>
          ${renderRiskTag(data.riskLevel)}
        </div>
        <div class="report-body">
          <div class="score-dashboard">
            ${renderGauge(data.score)}
            ${renderBMIBar(data.bmi, data.bmiInfo)}
          </div>
          ${renderReportSection('健康现状', data.status, false)}
          ${renderReportSection('主要问题', data.problems, true)}
          ${renderReportSection('潜在风险', data.risks, true)}
          ${renderReportSection('健康目标匹配分析', data.goalAnalysis, false)}
          ${renderReportSection('饮食建议', data.dietAdvice, true)}
          ${renderReportSection('运动建议', data.exerciseAdvice, true)}
          ${renderReportSection('作息建议', data.sleepAdvice, true)}
          ${renderReportSection('生活方式建议', data.lifestyleAdvice, true)}
        </div>
      </div>
    `;

    container.classList.remove('hidden');
    updateMedicalAdvice();
  }

  function renderExamAnalysis(examRisks) {
    const container = $('#examAnalysisReport');
    const now = new Date().toLocaleString('zh-CN');

    if (!examRisks.length) {
      container.innerHTML = `
        <div class="ai-report" style="margin-top:28px">
          <div class="report-body">
            <p class="report-text">未填写体检指标或所有指标均在正常范围内。如需更精准分析，请填写血压、血糖、血脂、肝功能等指标。</p>
          </div>
        </div>
      `;
      container.classList.remove('hidden');
      return;
    }

    const cards = examRisks.map(r => `
      <div class="exam-card risk-${r.level}">
        <div class="exam-card-title">
          ${r.type}分析
          ${renderRiskTag(r.level)}
        </div>
        <div class="exam-card-content">
          <p><strong>指标：</strong>${r.value}</p>
          <p><strong>评估：</strong>${r.status}</p>
          <p><strong>指标解释：</strong>${r.explanation}</p>
          <p><strong>可能原因：</strong>${r.causes}</p>
          <p><strong>健康提醒：</strong>${r.reminder}</p>
        </div>
      </div>
    `).join('');

    container.innerHTML = `
      <div class="ai-report">
        <div class="report-header">
          <div>
            <h3>🔬 体检结果智能解读</h3>
            <div class="report-meta">分析时间：${now} · AI 指标解读引擎</div>
          </div>
        </div>
        <div class="report-body">
          <div class="exam-cards">${cards}</div>
        </div>
      </div>
    `;

    container.classList.remove('hidden');
    updateMedicalAdvice();
  }

  function updateMedicalAdvice() {
    if (!state.preliminaryReport) return;

    const examRisks = state.examAnalysis || [];
    const advice = generateMedicalAdvice(
      state.preliminaryReport.score,
      state.preliminaryReport.riskLevel,
      examRisks.length ? examRisks : null,
      state.healthInfo
    );

    state.medicalAdvice = advice;

    $('#medicalAdvice').innerHTML = `
      <div class="medical-result risk-${advice.level}">
        <div class="medical-icon">${advice.icon}</div>
        <div class="medical-title">${advice.title}</div>
        ${renderRiskTag(advice.level)}
        <p class="medical-desc" style="margin-top:16px">${advice.desc}</p>
      </div>
    `;
  }

  function renderFinalReport(data) {
    const container = $('#finalReport');
    const now = new Date().toLocaleString('zh-CN');

    container.innerHTML = `
      <div class="ai-report">
        <div class="report-header" style="background:linear-gradient(135deg,#34C759 0%,#007AFF 100%)">
          <div>
            <h3>📋 最终健康管理方案</h3>
            <div class="report-meta">生成时间：${now} · HealthPilot AI 综合引擎</div>
          </div>
          ${renderRiskTag(data.riskLevel)}
        </div>
        <div class="report-body">
          <div class="final-score-banner">
            ${renderGauge(data.score)}
            <div style="text-align:center">
              <div style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:8px">综合风险等级</div>
              ${renderRiskTag(data.riskLevel)}
              <div style="margin-top:12px;font-size:0.85rem;color:var(--text-secondary)">BMI: ${data.bmi} (${data.bmiInfo.category})</div>
            </div>
          </div>

          <div class="report-section">
            <div class="report-section-title">健康画像</div>
            <div class="profile-tags">${data.healthProfile.map(t => `<span class="profile-tag">${t}</span>`).join('')}</div>
          </div>

          <div class="report-section">
            <div class="report-section-title">风险画像</div>
            <div class="profile-tags">${data.riskProfile.map(t => `<span class="profile-tag" style="background:rgba(255,59,48,0.1);color:#D70015">${t}</span>`).join('')}</div>
          </div>

          ${renderReportSection('近期重点任务', data.priorityTasks, true)}
          ${renderReportSection('长期管理建议', data.lifestyleAdvice, true)}
          ${renderReportSection('饮食建议', data.dietAdvice, true)}
          ${renderReportSection('运动建议', data.exerciseAdvice, true)}
          ${renderReportSection('睡眠建议', data.sleepAdvice, true)}
          ${renderReportSection('复查建议', data.followUpAdvice, true)}
          ${renderReportSection('最终总结', data.summary, false)}
        </div>
      </div>
    `;

    container.classList.remove('hidden');
  }

  // ===== 事件处理 =====
  function handleGenerateReport() {
    const info = validateHealthInfo();
    if (!info) {
      scrollTo('#module-info');
      return;
    }

    const goals = getSelectedGoals();
    state.healthInfo = info;
    state.goals = goals;

    const btn = $('#generateReportBtn');
    simulateLoading(btn, () => {
      const bmi = calcBMI(info.weight, info.height);
      const bmiInfo = classifyBMI(bmi);
      const examData = collectExamData();
      if (examData) state.examData = examData;

      const score = calcHealthScore(info, examData);
      const examRisks = examData ? analyzeExamMetrics(examData) : [];
      const riskLevel = getRiskLevel(score, examRisks);

      const report = {
        bmi, bmiInfo, score, riskLevel,
        status: generateHealthStatus(info, bmi, bmiInfo, score),
        problems: generateMainProblems(info, bmiInfo),
        risks: generatePotentialRisks(info, bmiInfo, riskLevel),
        goalAnalysis: generateGoalAnalysis(goals, info, bmiInfo),
        dietAdvice: generateDietAdvice(info, bmiInfo, goals),
        exerciseAdvice: generateExerciseAdvice(info, bmiInfo, goals),
        sleepAdvice: generateSleepAdvice(info, goals),
        lifestyleAdvice: generateLifestyleAdvice(info)
      };

      state.preliminaryReport = report;
      renderPreliminaryReport(report);
      showToast('初步健康报告已生成');
      scrollTo('#preliminaryReport');
    });
  }

  function handleAnalyzeExam() {
    if (!state.healthInfo) {
      showToast('请先填写个人信息并生成初步健康报告');
      scrollTo('#module-info');
      return;
    }

    const examData = collectExamData();
    if (!examData) {
      showToast('请至少填写一项体检指标');
      scrollTo('#module-exam');
      return;
    }

    state.examData = examData;

    const btn = $('#analyzeExamBtn');
    simulateLoading(btn, () => {
      const examRisks = analyzeExamMetrics(examData);
      state.examAnalysis = examRisks;

      if (state.preliminaryReport) {
        const newScore = calcHealthScore(state.healthInfo, examData);
        state.preliminaryReport.score = newScore;
        state.preliminaryReport.riskLevel = getRiskLevel(newScore, examRisks);
      }

      renderExamAnalysis(examRisks);
      showToast('体检结果分析完成');
      scrollTo('#examAnalysisReport');
    });
  }

  function handleGenerateFinal() {
    if (!state.preliminaryReport) {
      showToast('请先生成初步健康报告');
      scrollTo('#module-report');
      return;
    }

    const btn = $('#generateFinalBtn');
    simulateLoading(btn, () => {
      const info = state.healthInfo;
      const goals = state.goals;
      const examData = state.examData;
      const examRisks = state.examAnalysis || (examData ? analyzeExamMetrics(examData) : []);

      const bmi = state.preliminaryReport.bmi;
      const bmiInfo = state.preliminaryReport.bmiInfo;
      const score = calcHealthScore(info, examData);
      const riskLevel = getRiskLevel(score, examRisks);

      const finalData = {
        bmi, bmiInfo, score, riskLevel,
        healthProfile: generateHealthProfile(info, bmiInfo, score),
        riskProfile: generateRiskProfile(examRisks, riskLevel, info),
        priorityTasks: generatePriorityTasks(info, goals, bmiInfo, examRisks),
        lifestyleAdvice: generateLifestyleAdvice(info),
        dietAdvice: generateDietAdvice(info, bmiInfo, goals),
        exerciseAdvice: generateExerciseAdvice(info, bmiInfo, goals),
        sleepAdvice: generateSleepAdvice(info, goals),
        followUpAdvice: generateFollowUpAdvice(examRisks, riskLevel),
        summary: generateFinalSummary(info, score, riskLevel, goals)
      };

      renderFinalReport(finalData);
      updateMedicalAdvice();
      showToast('最终健康管理方案已生成');
      scrollTo('#finalReport');
    }, 2200);
  }

  function handleUploadReport() {
    showModal(
      '上传体检报告',
      '未来版本将支持 PDF 和图片体检报告自动解析。届时您可以直接上传体检报告，AI 将自动识别并提取关键指标，为您提供更精准的健康分析。敬请期待！'
    );
  }

})();
