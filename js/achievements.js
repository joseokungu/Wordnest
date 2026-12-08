// achievements.js - badges loaded from data/achievements.json
export async function loadAchievements() {
  try {
    const response = await fetch("data/achievements.json");
    if (!response.ok) throw new Error("Status " + response.status);
    return await response.json();
  } catch (error) {
    console.warn("Badges unavailable:", error);
    return [];
  }
}

// metrics = result of computeMetrics()
export function evaluateAchievements(list, metrics) {
  return list.map((badge) => {
    const value = metrics[badge.metric] || 0;
    return { ...badge, value: Math.min(value, badge.target), unlocked: value >= badge.target };
  });
}
