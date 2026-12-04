/**
 * Build a realistic weekly revision schedule that respects the student's
 * daily study hour budget and prioritizes nearest exams + difficult topics.
 */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function buildRealisticWeeklyTasks({
  exams = [],
  subjects = [],
  topicProgress = [],
  dailyStudyHours = 3,
}) {
  const dailyBudgetMins = Math.min(Math.max(Number(dailyStudyHours) || 3, 1), 10) * 60;
  const now = new Date();

  // Map topic difficulty ratings
  const difficultyMap = new Map();
  for (const tp of topicProgress) {
    difficultyMap.set(`${tp.subjectName}:${tp.topic}`.toLowerCase(), tp.status);
  }

  // Score subjects by nearest exam urgency
  const examScoreBySubject = new Map();
  for (const ex of exams) {
    const daysLeft = Math.max(1, Math.ceil((new Date(ex.examDate) - now) / (1000 * 60 * 60 * 24)));
    const urgency = 100 / daysLeft;
    const prev = examScoreBySubject.get(ex.subjectName) || 0;
    if (urgency > prev) examScoreBySubject.set(ex.subjectName, urgency);
  }

  // Collect candidate study items
  const candidates = [];

  for (const tp of topicProgress) {
    const diffWeight = tp.status === 'Difficult' ? 40 : tp.status === 'Okay' ? 20 : 5;
    const examUrgency = examScoreBySubject.get(tp.subjectName) || 5;
    candidates.push({
      subject: tp.subject || null,
      subjectName: tp.subjectName,
      title: `${tp.subjectName} · ${tp.topic}`,
      difficulty: tp.status,
      durationMinutes: tp.status === 'Difficult' ? 50 : tp.status === 'Okay' ? 40 : 25,
      priority: diffWeight + examUrgency,
    });
  }

  for (const sub of subjects) {
    const topics = Array.isArray(sub.syllabusTopics) && sub.syllabusTopics.length > 0
      ? sub.syllabusTopics
      : [`${sub.fullName || sub.name} Core Revision`];

    for (const topic of topics) {
      const key = `${sub.name}:${topic}`.toLowerCase();
      if (difficultyMap.has(key)) continue;
      const examUrgency = examScoreBySubject.get(sub.name) || 5;
      candidates.push({
        subject: sub._id || null,
        subjectName: sub.name,
        title: `${sub.name} · ${topic}`,
        difficulty: 'Okay',
        durationMinutes: 40,
        priority: 15 + examUrgency,
      });
    }
  }

  // If user only added exams so far, generate focused exam prep blocks
  if (candidates.length === 0 && exams.length > 0) {
    for (const ex of exams) {
      const units = ex.syllabusUnits?.length ? ex.syllabusUnits : ['Core Concepts & Past Questions'];
      for (const unit of units) {
        candidates.push({
          subject: ex.subject || null,
          subjectName: ex.subjectName,
          title: `${ex.subjectName} · ${unit}`,
          difficulty: 'Difficult',
          durationMinutes: 45,
          priority: 50,
        });
      }
    }
  }

  // Fallback starter block if nothing exists yet
  if (candidates.length === 0) {
    candidates.push(
      { subjectName: 'GENERAL', title: 'GENERAL · Organize Notes & Syllabus', difficulty: 'Easy', durationMinutes: 30, priority: 10 },
      { subjectName: 'GENERAL', title: 'GENERAL · First Concept Summary Review', difficulty: 'Okay', durationMinutes: 40, priority: 8 }
    );
  }

  candidates.sort((a, b) => b.priority - a.priority);

  // Distribute realistically across Mon-Sun without exceeding dailyBudgetMins or 3 blocks/day
  const dayMinutes = Object.fromEntries(DAYS.map((d) => [d, 0]));
  const dayCounts = Object.fromEntries(DAYS.map((d) => [d, 0]));
  const scheduled = [];

  let dayIdx = 0;
  for (const item of candidates) {
    let placed = false;
    for (let attempt = 0; attempt < DAYS.length; attempt += 1) {
      const day = DAYS[(dayIdx + attempt) % DAYS.length];
      if (
        dayMinutes[day] + item.durationMinutes <= dailyBudgetMins &&
        dayCounts[day] < 3
      ) {
        dayMinutes[day] += item.durationMinutes;
        dayCounts[day] += 1;
        scheduled.push({
          subject: item.subject,
          subjectName: item.subjectName,
          day,
          title: item.title,
          durationMinutes: item.durationMinutes,
          difficulty: item.difficulty,
          completed: false,
        });
        dayIdx = (dayIdx + attempt + 1) % DAYS.length;
        placed = true;
        break;
      }
    }
    if (!placed) break; // Respect weekly capacity rather than overloading days
  }

  return scheduled;
}

module.exports = { buildRealisticWeeklyTasks };
