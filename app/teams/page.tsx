'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, Users, RefreshCw, PlusCircle, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { Team, Player } from '@/types/cricket';
import TeamLogo from '@/components/TeamLogo';
import PlayerAvatar from '@/components/PlayerAvatar';

export default function RegisteredTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    const [teamsRes, playersRes] = await Promise.all([
      supabase.from('teams').select('*').order('name'),
      supabase.from('players').select('*').order('name'),
    ]);

    if (teamsRes.data) setTeams(teamsRes.data);
    if (playersRes.data) setPlayers(playersRes.data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const getTeamPlayers = (teamId: string) => {
    return players.filter((p) => p.team_id === teamId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-blue-950 flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-blue-600" />
            Registered Tournament Teams
          </h1>
          <p className="text-sm text-slate-600">
            Official confirmed squads registered for CSSA Cricket Fiesta &apos;27
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="p-2.5 text-blue-700 hover:bg-blue-50 bg-white border border-blue-200 rounded-xl shadow-sm transition"
            title="Refresh Teams"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4" />
            Register Team
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-500">Loading registered teams...</div>
      ) : teams.length === 0 ? (
        <div className="bg-white border border-blue-100 rounded-2xl p-12 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-blue-950">No teams registered yet</h3>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            Be the first batch or department to register your squad!
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow-sm transition"
          >
            Register Team Now
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {teams.map((team) => {
            const squad = getTeamPlayers(team.id);
            const captain = squad.find((p) => p.is_captain);
            const isExpanded = selectedTeamId === team.id;

            return (
              <div
                key={team.id}
                className="bg-white border border-blue-100 rounded-2xl p-5 shadow-sm hover:border-blue-300 transition space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <TeamLogo
                      name={team.name}
                      shortName={team.short_name}
                      logoUrl={team.logo_url}
                      size={52}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-bold text-blue-950 text-base truncate">
                          {team.name}
                        </h3>
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-50 border border-blue-200 font-mono font-bold text-blue-700">
                          {team.short_name}
                        </span>
                        {team.academic_year && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold">
                            {team.academic_year}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {captain ? `Captain: ${captain.name} • ` : ''}
                        {squad.length} Players
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedTeamId(isExpanded ? null : team.id)}
                    className="text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg border border-blue-200 transition"
                  >
                    {isExpanded ? 'Hide Squad' : 'View Squad'}
                  </button>
                </div>

                {/* Expanded Squad Roster */}
                {isExpanded && (
                  <div className="pt-3 border-t border-blue-50 space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900">
                      Squad Members ({squad.length})
                    </h4>
                    {squad.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No players recorded.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                        {squad.map((pl) => (
                          <div
                            key={pl.id}
                            className="flex items-center gap-2.5 p-2 bg-blue-50/50 rounded-xl border border-blue-100 text-xs"
                          >
                            <PlayerAvatar
                              name={pl.name}
                              photoUrl={pl.photo_url}
                              size={28}
                            />
                            <div className="flex-1 min-w-0">
                              <span className="font-bold text-blue-950 truncate block">
                                {pl.name}
                                {pl.jersey_number ? ` (#${pl.jersey_number})` : ''}
                              </span>
                              <span className="text-[10px] text-blue-600">
                                {pl.role}
                                {pl.is_captain ? ' • (C)' : ''}
                                {pl.is_wicket_keeper ? ' • (WK)' : ''}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
