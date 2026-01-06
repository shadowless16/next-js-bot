
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import PostHistory from '@/models/PostHistory';

export async function GET() {
  try {
    await dbConnect();
    
    const recentPosts = await PostHistory.find({})
      .sort({ timestamp: -1 })
      .limit(20)
      .lean();

    return NextResponse.json({ 
      success: true, 
      posts: recentPosts 
    });
  } catch (error) {
    console.error("Failed to fetch history:", error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
