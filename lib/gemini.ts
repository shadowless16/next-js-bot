
import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
const model = genAI ? genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' }) : null;

// Content Pillars with weights ( weights logic handled in scheduler, but keys listed here for ref)
export type Pillar = 'value_bombs' | 'build_in_public' | 'engagement_hooks' | 'mini_tutorials' | 'real_talk' | 'tech_threads' | 'learning_journey' | 'questions';
export type Platform = 'twitter' | 'linkedin';

const PROMPTS = {
  twitter: {
    value_bombs: `Generate a value-packed tweet for student developers.
STRUCTURE:
"[Specific lesson/tip]. [How it helped]. [Question to engage]"
EXAMPLES:
- "Fixed a 4-hour bug by checking my HTTP method. GET vs POST = everything. What's your longest bug hunt?"
- "Learned: console.log() before AND after the function. Saved me 2 hours today. What's your debug trick?"
RULES:
- Max 280 chars
- MUST be specific
- MUST end with ?
- 0-1 emoji
- Teach something actionable
Generate ONLY the tweet.`,

    build_in_public: `Generate a build-in-public tweet with a WIN.
STRUCTURE:
"[What you shipped/built]. [Specific metric or achievement]. [Question]"
EXAMPLES:
- "Deployed my first Next.js app to Vercel today! 3 days of work, 47 commits. What was your first deployment like?"
RULES:
- Max 280 chars
- Include a number/metric
- Focus on the WIN
- End with ?
- 1-2 emojis
Generate ONLY the tweet.`,

    engagement_hooks: `Generate a poll or question that DEMANDS an answer.
EXAMPLES:
- "Your go-to for learning: A) YouTube tutorials B) Documentation C) Build & Google D) ChatGPT/AI"
- "VS Code vs Cursor vs Windsurf - which one and why?"
RULES:
- Max 280 chars
- MUST end with ?
- Make it relatable
- 0-1 emoji
Generate ONLY the question.`,

    mini_tutorials: `Generate a mini how-to tweet.
STRUCTURE:
"How to [solve X]: 1. [step] 2. [step] 3. [step]. Which step do you skip?"
RULES:
- Max 280 chars
- Numbered list
- End with ?
- Actionable steps
Generate ONLY the tweet.`,

    real_talk: `Generate a 'Real Talk' tweet for developers.
Focus on: Imposter syndrome, burnout, or the reality of coding vs tutorials.
RULES:
- Max 280 chars
- Relatable and raw
- End with a question connecting to others
Generate ONLY the tweet.`,

    tech_threads: `Generate a short tech insight tweet (could be thread starter but stand alone).
Topic: Modern web dev (React, Next.js, APIs).
RULES:
- Max 280 chars
- Insightful
- End with ?
Generate ONLY the tweet.`,

    learning_journey: `Generate a tweet about the learning journey.
Focus: "What I didn't know yesterday vs today".
RULES:
- Max 280 chars
- Inspiring but grounded
- End with ?
Generate ONLY the tweet.`
  },
  linkedin: {
    // LinkedIn prompt generator function since it needs dynamic time
    generate: (pillar: string, timeOfDay: string) => {
      const length = timeOfDay === 'evening' ? "100-150 words" : (timeOfDay === 'afternoon' ? "60-90 words" : "40-60 words");
      const openings = [
        "Here's what I learned this week:", "Quick lesson from today:", "Something clicked for me:",
        "Real talk about", "I want to share", "Here's the thing about"
      ];
      
      return `Nigerian student developer LinkedIn post about ${pillar.replace('_', ' ')}.
ENGAGEMENT FORMULA:
1. HOOK (first line): "${openings[Math.floor(Math.random() * openings.length)]}" + specific topic
2. VALUE: Share the lesson/tip/win with specifics
3. PROOF: Quick example or result
4. CTA: End with engaging question

RULES:
- Length: ${length}
- Nigerian English (natural, professional)
- NO "honestly", "this thing is not easy"
- Specific examples > vague feelings
- Max 2 emojis
- End with clear question
- 2-3 hashtags
- Plain text only
Generate ONLY the post.`;
    }
  }
};

export async function generateContent(pillar: string, platform: Platform, recentContext: string = ""): Promise<string | null> {
  if (!apiKey || !model) {
    console.error("Gemini API Key missing");
    return null;
  }

  let prompt = "";
  
  // Base Negative Prompt (Static)
  const baseRules = `\n\nCRITICAL: Do NOT generate content about "procrastination" or "breaking tasks into tiny pieces" or "setting a timer".`;

  // Dynamic Context (History)
  const contextInstruction = recentContext 
    ? `\n\nRECENTLY POSTED CONTENT (DO NOT REPEAT THESE TOPICS/PHRASES):\n${recentContext}\n\nGenerate something FRESH and UNIQUE.`
    : "";


  if (platform === 'twitter') {
    // @ts-expect-error - dynamic access
    prompt = PROMPTS.twitter[pillar] || PROMPTS.twitter.value_bombs;
    
    // Add specific instruction for 'questions' pillar
    if (pillar === 'questions') {
        prompt = `Generate a short, engaging question for developers to drive comments. 
        Examples: "VS Code or IntelliJ?", "What's the one VS Code extension you can't live without?", "Dark mode or Light mode?".
        Keep it under 280 chars. DO NOT use hashtags.`;
    }

    prompt += baseRules + contextInstruction;
  } else if (platform === 'linkedin') {
    const hour = new Date().getHours();
    const timeOfDay = hour >= 18 ? 'evening' : (hour >= 12 ? 'afternoon' : 'morning');
    
    if (pillar === 'questions') {
         prompt = `Generate a professional yet engaging question for LinkedIn developers.
         Topic: Coding tools, workflow, career advice, or tech trends.
         Goal: Get people to comment with their opinion.
         Format: Short intro + Question + "Thoughts?".`;
    } else {
        prompt = PROMPTS.linkedin.generate(pillar, timeOfDay);
    }
    
    prompt += baseRules + contextInstruction;
  }

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = response.text();
    
    // Cleanup
    text = text.replace(/^["']|["']$/g, ''); // Remove quotes if LLM adds them
    return text.trim();
  } catch (error) {
    console.error("Error generating content:", error);
    return null;
  }
}

export async function generateImagePrompt(postContent: string): Promise<string | null> {
    if (!apiKey || !model) return null;

    // Randomly decide focus to ensure variety
    const focusType = Math.random() > 0.4 ? 'OBJECTS' : 'PEOPLE';

    let focusRule = "";
    if (focusType === 'OBJECTS') {
        focusRule = `
    - FOCUS: Tech objects, code screens, minimalist setups, or abstract tech concepts.
    - NO FACES: Do typically NOT show people faces, focus on hands typing, screens, or hardware.
    - Examples: "A close up of Python code on a dark mode monitor", "A sleek laptop on a wooden desk with a coffee", "3D render of the Rust programming language logo".
    `;
    } else {
        focusRule = `
    - FOCUS: A Developer or Tech Professional in a modern setting.
    - SUBJECT: Must explicitly describe a BLACK / AFRICAN developer.
    - ANGLE: VARY the angle (over-the-shoulder, wide shot).
    `;
    }

    const prompt = `Describe a high-quality, realistic, and professional image that perfectly visualizes this social media post:
    
    POST: "${postContent}"
    
    RULES:
    ${focusRule}
    - Style: Photorealistic, High-Definition, Unsplash-style photography.
    - Avoid: Generic "hacker in hoodie", text overlays, glitches.
    - Max 25 words.
    
    Generate ONLY the image description.`;
  
    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text().trim();
    } catch (error) {
      console.error("Error generating image prompt:", error);
      return null;
    }
}
