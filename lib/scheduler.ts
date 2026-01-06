
import { Pillar, Platform } from './gemini';

interface ScheduleTask {
  day: number; // 0 = Sunday, 1 = Monday, ...
  hour: number;
  minute: number;
  pillar: Pillar;
  platform: Platform | 'both';
}

// West Africa Time (WAT) is UTC+1
const TIMEZONE_OFFSET = 1;

// Schedule ported from scheduler.py
// Note: Python `schedule` lib uses 0-6 where 0?? No, usually 0=Monday in Python schedule lib?
// Python `schedule` actually handles days by name.
// JS Date.getDay(): 0 = Sunday, 1 = Monday.
// I will map them correctly.
const SCHEDULE: ScheduleTask[] = [
  // Monday (1)
  { day: 1, hour: 7, minute: 0, pillar: 'engagement_hooks', platform: 'twitter' },
  { day: 1, hour: 10, minute: 0, pillar: 'value_bombs', platform: 'twitter' },
  { day: 1, hour: 13, minute: 0, pillar: 'questions', platform: 'both' },
  { day: 1, hour: 16, minute: 0, pillar: 'build_in_public', platform: 'both' },
  { day: 1, hour: 20, minute: 0, pillar: 'real_talk', platform: 'twitter' },

  // Tuesday (2)
  { day: 2, hour: 7, minute: 30, pillar: 'mini_tutorials', platform: 'twitter' },
  { day: 2, hour: 11, minute: 0, pillar: 'tech_threads', platform: 'twitter' },
  { day: 2, hour: 14, minute: 0, pillar: 'questions', platform: 'both' },
  { day: 2, hour: 17, minute: 0, pillar: 'learning_journey', platform: 'linkedin' },
  { day: 2, hour: 21, minute: 0, pillar: 'engagement_hooks', platform: 'twitter' },

  // Wednesday (3)
  { day: 3, hour: 8, minute: 0, pillar: 'value_bombs', platform: 'both' },
  { day: 3, hour: 11, minute: 30, pillar: 'build_in_public', platform: 'twitter' },
  { day: 3, hour: 15, minute: 0, pillar: 'questions', platform: 'both' },
  { day: 3, hour: 18, minute: 0, pillar: 'real_talk', platform: 'twitter' },
  { day: 3, hour: 21, minute: 30, pillar: 'mini_tutorials', platform: 'twitter' },

  // Thursday (4)
  { day: 4, hour: 7, minute: 0, pillar: 'tech_threads', platform: 'twitter' },
  { day: 4, hour: 10, minute: 30, pillar: 'engagement_hooks', platform: 'twitter' },
  { day: 4, hour: 14, minute: 0, pillar: 'questions', platform: 'both' },
  { day: 4, hour: 17, minute: 30, pillar: 'learning_journey', platform: 'linkedin' },
  { day: 4, hour: 20, minute: 0, pillar: 'value_bombs', platform: 'twitter' },

  // Friday (5)
  { day: 5, hour: 8, minute: 30, pillar: 'build_in_public', platform: 'both' },
  { day: 5, hour: 11, minute: 0, pillar: 'real_talk', platform: 'twitter' },
  { day: 5, hour: 15, minute: 0, pillar: 'questions', platform: 'both' },
  { day: 5, hour: 18, minute: 30, pillar: 'mini_tutorials', platform: 'twitter' },
  { day: 5, hour: 22, minute: 0, pillar: 'tech_threads', platform: 'twitter' },

  // Saturday (6)
  { day: 6, hour: 10, minute: 0, pillar: 'learning_journey', platform: 'linkedin' },
  { day: 6, hour: 14, minute: 0, pillar: 'questions', platform: 'twitter' },
  { day: 6, hour: 18, minute: 0, pillar: 'engagement_hooks', platform: 'twitter' },

  // Sunday (0)
  { day: 0, hour: 11, minute: 0, pillar: 'real_talk', platform: 'twitter' },
  { day: 0, hour: 16, minute: 0, pillar: 'questions', platform: 'both' },
  { day: 0, hour: 20, minute: 0, pillar: 'value_bombs', platform: 'twitter' },
];

export function getTaskForTime(date: Date): ScheduleTask | null {
  // Convert UTC date to WAT (UTC+1)
  // We use string manipulation to be safe with timezone "parts"
  const watDate = new Date(date.getTime() + (TIMEZONE_OFFSET * 60 * 60 * 1000));
  
  const currentDay = watDate.getUTCDay(); // 0-6
  const currentHour = watDate.getUTCHours();
  const currentMinute = watDate.getUTCMinutes();

  console.log(`Checking schedule for WAT time: Day ${currentDay}, ${currentHour}:${currentMinute}`);

  // Find a task that is within the last 15 minutes window
  // Since Cron might run slightly off, or we run every 15 mins.
  // We check if (current_time - task_time) < 15 mins and > -5 mins
  
  // For simplicity: Exact hour match + minute within 10 min range?
  // Let's assume the cron runs every 10-15 mins.
  // We check for exact match or close match.
  
  return SCHEDULE.find(task => {
    if (task.day !== currentDay) return false;
    
    // Check if time is "now" (e.g. 7:30 task, current time is 7:35 -> match?)
    // Or strictly: task.hour == curHour && abs(task.min - curMin) < 10
    
    if (task.hour === currentHour) {
       // logic for minute: if cron runs every 15 mins (0, 15, 30, 45)
       // task is 30, current is 30 -> match.
       // task is 30, current is 35 -> match?
       // Let's implement a tolerance of +/- 5 mins.
       const diff = Math.abs(task.minute - currentMinute);
       return diff <= 5;
    }
    return false;
  }) || null;
}
