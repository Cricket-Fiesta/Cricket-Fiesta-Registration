export interface Tournament {
  id: string;
  name: string;
  year: number;
  overs_per_innings: number;
  status: 'upcoming' | 'ongoing' | 'completed';
  created_at?: string;
}

export interface Team {
  id: string;
  tournament_id?: string;
  name: string;
  short_name: string;
  academic_year?: string;
  logo_url: string | null;
  color_code: string;
  created_at?: string;
}

export interface Player {
  id?: string;
  team_id?: string;
  name: string;
  jersey_number?: number | null;
  role: 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper';
  batting_style?: string;
  bowling_style?: string;
  photo_url: string | null;
  is_captain?: boolean;
  is_wicket_keeper?: boolean;
  created_at?: string;
}

export interface RegistrationSettings {
  id: string;
  is_open: boolean;
  required_player_count: number;
  close_message?: string;
  match_day?: string | null;
  updated_at?: string;
}
