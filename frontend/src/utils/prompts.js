/**
 * MyDiary Keepsake Daily Prompts
 * 45+ curated, reflective, warm questions designed to spark meaningful journaling.
 */

export const DAILY_PROMPTS = [
  { id: 'dp-1', text: "What was a quiet moment today that made you pause and take a breath?", category: "mindfulness" },
  { id: 'dp-2', text: "If today had a color or a season's light, what would it look like and why?", category: "reflection" },
  { id: 'dp-3', text: "What is something someone said recently that lingered in your thoughts?", category: "memory" },
  { id: 'dp-4', text: "What is a small, ordinary kindness you experienced or gave today?", category: "gratitude" },
  { id: 'dp-5', text: "What did your body or mind ask for today, and how did you respond?", category: "self-care" },
  { id: 'dp-6', text: "Describe your surroundings right now as if writing to someone 50 years in the future.", category: "keepsake" },
  { id: 'dp-7', text: "What is something you are gradually learning to let go of?", category: "growth" },
  { id: 'dp-8', text: "What is a texture, sound, or scent from today you want to hold onto?", category: "sensory" },
  { id: 'dp-9', text: "Who is someone you haven't spoken to in a while that you wish well today?", category: "connection" },
  { id: 'dp-10', text: "What made you smile, laugh, or feel lighter today, however briefly?", category: "joy" },
  { id: 'dp-11', text: "What is something that felt challenging recently, and what gave you strength through it?", category: "resilience" },
  { id: 'dp-12', text: "What are you looking forward to this week, no matter how small or simple?", category: "hope" },
  { id: 'dp-13', text: "Write about an object near you right now and the history or memories it carries.", category: "keepsake" },
  { id: 'dp-14', text: "What was the most peaceful part of your day?", category: "mindfulness" },
  { id: 'dp-15', text: "What is a question you don't have the answer to right now, and how does that feel?", category: "reflection" },
  { id: 'dp-16', text: "If you could send a gentle note to yourself from five years ago, what would it say?", category: "growth" },
  { id: 'dp-17', text: "What is an unexpected beauty or detail you noticed outside today?", category: "nature" },
  { id: 'dp-18', text: "What is a boundary you honored for yourself recently?", category: "self-care" },
  { id: 'dp-19', text: "What music, song, or sound felt like home today?", category: "sensory" },
  { id: 'dp-20', text: "What is something you worked on or tried today that you feel honest pride about?", category: "growth" },
  { id: 'dp-21', text: "Who made you feel understood or accepted this past week?", category: "connection" },
  { id: 'dp-22', text: "What is a habit or ritual that brings comfort to your mornings or evenings?", category: "mindfulness" },
  { id: 'dp-23', text: "If you could freeze one hour from this past week in amber, which one would it be?", category: "memory" },
  { id: 'dp-24', text: "What is a comfort food or warm drink that nourished you recently?", category: "sensory" },
  { id: 'dp-25', text: "What was an unspoken thought you kept to yourself today?", category: "honesty" },
  { id: 'dp-26', text: "How has the weather outside mirrored or differed from your internal landscape?", category: "reflection" },
  { id: 'dp-27', text: "What is something you used to worry about that simply doesn't matter anymore?", category: "perspective" },
  { id: 'dp-28', text: "What is a skill or perspective you admire in someone close to you?", category: "gratitude" },
  { id: 'dp-29', text: "What gave you a spark of curiosity or enthusiasm today?", category: "curiosity" },
  { id: 'dp-30', text: "What would your ideal quiet Sunday afternoon look like this time of year?", category: "imagination" },
  { id: 'dp-31', text: "What is a promise you want to make to yourself for the coming month?", category: "intention" },
  { id: 'dp-32', text: "What piece of art, book page, or photograph moved you recently?", category: "inspiration" },
  { id: 'dp-33', text: "What was the very first thought you had when waking up today?", category: "mindfulness" },
  { id: 'dp-34', text: "What is something difficult you forgave yourself or someone else for?", category: "growth" },
  { id: 'dp-35', text: "Where did your mind wander today when you weren't actively trying to think?", category: "reflection" },
  { id: 'dp-36', text: "What is a space in your home that brings you calm, and what makes it special?", category: "sanctuary" },
  { id: 'dp-37', text: "What is a compliment you received that you secretly cherished?", category: "gratitude" },
  { id: 'dp-38', text: "If you were to dedicate this page to someone or something, who would it be?", category: "dedication" },
  { id: 'dp-39', text: "What is a truth you've been avoiding saying out loud?", category: "honesty" },
  { id: 'dp-40', text: "What is something you observed on your walk or commute today that felt poetic?", category: "observation" },
  { id: 'dp-41', text: "How did you show patience toward someone or yourself today?", category: "growth" },
  { id: 'dp-42', text: "What is something you loved doing as a child that you haven't done in years?", category: "nostalgia" },
  { id: 'dp-43', text: "What does rest look like to you when you are truly resting?", category: "self-care" },
  { id: 'dp-44', text: "Write about a crossroad you faced and how that decision shaped who you are today.", category: "memory" },
  { id: 'dp-45', text: "What is one thing that made today distinctly today and not any other day?", category: "keepsake" },
  { id: 'dp-46', text: "What is a feeling you're experiencing right now that doesn't have an easy English word?", category: "reflection" },
  { id: 'dp-47', text: "If tonight could end with one lingering feeling, what do you wish it to be?", category: "intention" }
];

/**
 * Returns today's prompt based deterministically on day of the year.
 */
export function getDailyPrompt() {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const diff = now - startOfYear;
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  const index = Math.abs(dayOfYear) % DAILY_PROMPTS.length;
  return DAILY_PROMPTS[index];
}

/**
 * Returns a random prompt from the pool, excluding the specified current ID.
 */
export function getRandomPrompt(currentId = null) {
  const pool = DAILY_PROMPTS.filter(p => p.id !== currentId);
  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex] || DAILY_PROMPTS[0];
}
