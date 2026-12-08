// categories.js - default categories (JSON file) + custom ones (localStorage)
import { getCustomCategories, addCustomCategory } from "./storage.js";

const FALLBACK = [{ id: "general", name: "General", color: "#3B4BA0" }];

export async function loadCategories() {
  let defaults;
  try {
    const response = await fetch("data/categories.json");
    if (!response.ok) throw new Error("Status " + response.status);
    defaults = await response.json();
  } catch (error) {
    console.warn("Using fallback categories:", error);
    defaults = FALLBACK;
  }
  const custom = getCustomCategories().map((name) => ({ id: name.toLowerCase(), name, color: "#5B6275" }));
  return [...defaults, ...custom];
}

// existing = array returned by loadCategories()
export function createCategory(name, existing) {
  const clean = name.trim().replace(/\s+/g, " ");
  if (!clean) return { ok: false, message: "Type a category name." };
  if (clean.length > 24) return { ok: false, message: "Use 24 characters or fewer." };
  if (existing.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
    return { ok: false, message: "This category already exists." };
  }
  addCustomCategory(clean);
  return { ok: true, name: clean };
}
