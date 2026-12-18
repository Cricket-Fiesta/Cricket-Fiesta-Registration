import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { supabase } from '@/lib/supabaseClient';

const SETTINGS_FILE_PATH = path.join(process.cwd(), 'data', 'registration-settings.json');

interface RegistrationSettingsData {
  id: string;
  is_open: boolean;
  required_player_count: number;
  close_message: string;
  match_day: string | null;
  updated_at: string;
}

const DEFAULT_SETTINGS: RegistrationSettingsData = {
  id: 'default',
  is_open: true,
  required_player_count: 11,
  close_message: 'Team registration for Cricket Fiesta 27 is currently closed by the tournament administrators.',
  match_day: null,
  updated_at: new Date().toISOString(),
};

function readLocalSettings(): RegistrationSettingsData {
  try {
    if (fs.existsSync(SETTINGS_FILE_PATH)) {
      const raw = fs.readFileSync(SETTINGS_FILE_PATH, 'utf-8');
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch (err) {
    console.error('Failed to read local settings file:', err);
  }
  return DEFAULT_SETTINGS;
}

function writeLocalSettings(data: RegistrationSettingsData) {
  try {
    const dir = path.dirname(SETTINGS_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(SETTINGS_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write local settings file:', err);
  }
}

// Add CORS headers for Admin cross-origin calls (port 3001 -> port 3002)
function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: corsHeaders(),
  });
}

export async function GET() {
  let settings = readLocalSettings();

  // Try Supabase if table exists
  try {
    const { data, error } = await supabase
      .from('registration_settings')
      .select('*')
      .eq('id', 'default')
      .single();

    if (!error && data) {
      settings = {
        id: 'default',
        is_open: data.is_open ?? settings.is_open,
        required_player_count: data.required_player_count ?? settings.required_player_count,
        close_message: data.close_message ?? settings.close_message,
        match_day: 'match_day' in data ? data.match_day : settings.match_day,
        updated_at: data.updated_at ?? new Date().toISOString(),
      };
      writeLocalSettings(settings);
    }
  } catch (err) {
    // Supabase fallback - continue with local settings
  }

  return NextResponse.json(settings, {
    headers: {
      ...corsHeaders(),
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const current = readLocalSettings();

    const updated: RegistrationSettingsData = {
      id: 'default',
      is_open: typeof body.is_open === 'boolean' ? body.is_open : current.is_open,
      required_player_count:
        typeof body.required_player_count === 'number'
          ? body.required_player_count
          : current.required_player_count,
      close_message:
        typeof body.close_message === 'string'
          ? body.close_message.trim()
          : current.close_message,
      match_day:
        typeof body.match_day === 'string' && body.match_day.trim()
          ? body.match_day
          : body.match_day === null
            ? null
            : current.match_day,
      updated_at: new Date().toISOString(),
    };

    // Save locally
    writeLocalSettings(updated);

    // Also attempt Supabase sync
    try {
      await supabase
        .from('registration_settings')
        .upsert(updated, { onConflict: 'id' });
    } catch {
      // Ignore if table does not exist yet
    }

    return NextResponse.json({ success: true, settings: updated }, {
      headers: corsHeaders(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Invalid request' }, {
      status: 400,
      headers: corsHeaders(),
    });
  }
}
