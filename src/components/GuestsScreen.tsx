import React, { useMemo, useState } from 'react';
import { Download, Plus, Trash2, Users } from 'lucide-react';
import type { GuestEntry, RsvpStatus } from '../types/wedding';

interface GuestsScreenProps {
  guests: GuestEntry[];
  onAddGuest: (guest: Omit<GuestEntry, 'id'>) => void;
  onUpdateGuest: (id: string, patch: Partial<GuestEntry>) => void;
  onDeleteGuest: (id: string) => void;
  onOpen3DStudio: () => void;
}

const DIETARY_OPTIONS = ['None', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Pescatarian', 'Nut Allergy', 'Halal', 'Kosher'];

export const GuestsScreen: React.FC<GuestsScreenProps> = ({
  guests,
  onAddGuest,
  onUpdateGuest,
  onDeleteGuest,
  onOpen3DStudio,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [partySize, setPartySize] = useState(1);
  const [dietary, setDietary] = useState('None');
  const [rsvpFilter, setRsvpFilter] = useState<'All' | RsvpStatus>('All');

  const stats = useMemo(() => {
    const confirmed = guests.filter((g) => g.rsvp === 'Confirmed').reduce((s, g) => s + g.partySize, 0);
    const pending = guests.filter((g) => g.rsvp === 'Pending').reduce((s, g) => s + g.partySize, 0);
    const declined = guests.filter((g) => g.rsvp === 'Declined').reduce((s, g) => s + g.partySize, 0);
    const dietaryCount = guests.filter((g) => g.rsvp !== 'Declined' && g.dietary !== 'None').length;
    return { confirmed, pending, declined, dietaryCount };
  }, [guests]);

  const filtered = useMemo(
    () => guests.filter((g) => rsvpFilter === 'All' || g.rsvp === rsvpFilter),
    [guests, rsvpFilter]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddGuest({
      name: name.trim(),
      email: email.trim() || 'guest@example.com',
      partySize,
      rsvp: 'Pending',
      dietary,
      tableNumber: null,
      side: 'Mutual',
    });
    setName('');
    setEmail('');
    setPartySize(1);
    setDietary('None');
  };

  const handleExportCsv = () => {
    const headers = ['Name', 'Email', 'PartySize', 'RSVP', 'Dietary', 'TableNumber'];
    const rows = guests.map((g) => [
      `"${g.name.replace(/"/g, '""')}"`,
      g.email,
      String(g.partySize),
      g.rsvp,
      g.dietary,
      g.tableNumber ? `Table ${g.tableNumber}` : 'Unassigned',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'atelier-vow-guest-list.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E4E6E1] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#5A605A]">RSVP, Dietary Tracking & 3D Table Assignment</p>
          <h2 className="font-display text-3xl font-semibold text-[#171A17] mt-1">
            Guest List & Seating Chart
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#5A605A] mt-2">
            <span className="font-mono-num text-[#2D4A3E] font-semibold">{stats.confirmed} Confirmed</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{stats.pending} Pending</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{stats.declined} Declined</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{stats.dietaryCount} Special Dietary</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpen3DStudio}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <Users className="w-4 h-4" />
            View 3D Seating Layout
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D7D0] text-[#171A17] hover:bg-[#F4F5F3] text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Add Guest Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-[#E4E6E1] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Guest or couple name…"
          className="md:col-span-4 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D7D0] text-sm text-[#171A17]"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email (optional)"
          className="md:col-span-3 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D7D0] text-sm text-[#171A17]"
        />
        <select
          aria-label="Party size"
          value={partySize}
          onChange={(e) => setPartySize(Number(e.target.value))}
          className="md:col-span-2 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs bg-white text-[#171A17]"
        >
          <option value={1}>1 Guest</option>
          <option value={2}>2 Guests</option>
          <option value={3}>3 Guests</option>
          <option value={4}>4 Guests</option>
        </select>
        <select
          aria-label="Dietary preference"
          value={dietary}
          onChange={(e) => setDietary(e.target.value)}
          className="md:col-span-2 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4D7D0] text-xs bg-white text-[#171A17]"
        >
          {DIETARY_OPTIONS.map((d) => (
            <option key={d} value={d}>
              {d === 'None' ? 'Standard Menu' : d}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="md:col-span-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#2D4A3E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </form>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {(['All', 'Confirmed', 'Pending', 'Declined'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setRsvpFilter(status)}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap ${
              rsvpFilter === status
                ? 'bg-[#2D4A3E] text-white'
                : 'bg-white border border-[#E4E6E1] text-[#5A605A]'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Guest Table */}
      <div className="bg-white border border-[#E4E6E1] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8F8F6] border-b border-[#E4E6E1] text-xs text-[#5A605A]">
                <th className="py-3.5 px-5 font-medium">Guest / Party</th>
                <th className="py-3.5 px-4 font-medium">Party</th>
                <th className="py-3.5 px-4 font-medium">RSVP</th>
                <th className="py-3.5 px-4 font-medium">Dietary</th>
                <th className="py-3.5 px-4 font-medium">3D Table</th>
                <th className="py-3.5 px-4 font-medium text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F1EE] text-sm">
              {filtered.map((guest) => (
                <tr key={guest.id} className="hover:bg-[#FAFAFA]">
                  <td className="py-3.5 px-5">
                    <p className="font-medium text-[#171A17]">{guest.name}</p>
                    <p className="text-xs text-[#5A605A]">{guest.email}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono-num text-xs text-[#171A17]">{guest.partySize}</td>
                  <td className="py-3.5 px-4">
                    <select
                      aria-label={`RSVP for ${guest.name}`}
                      value={guest.rsvp}
                      onChange={(e) => onUpdateGuest(guest.id, { rsvp: e.target.value as RsvpStatus })}
                      className="text-xs border border-[#D4D7D0] rounded-lg px-2.5 py-1.5 bg-white text-[#171A17]"
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="Pending">Pending</option>
                      <option value="Declined">Declined</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      aria-label={`Dietary for ${guest.name}`}
                      value={guest.dietary}
                      onChange={(e) => onUpdateGuest(guest.id, { dietary: e.target.value })}
                      className="text-xs border border-[#D4D7D0] rounded-lg px-2.5 py-1.5 bg-white text-[#171A17]"
                    >
                      {DIETARY_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      aria-label={`Table for ${guest.name}`}
                      value={guest.tableNumber ?? ''}
                      onChange={(e) =>
                        onUpdateGuest(guest.id, {
                          tableNumber: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="text-xs border border-[#D4D7D0] rounded-lg px-2.5 py-1.5 bg-white text-[#171A17]"
                    >
                      <option value="">Unassigned</option>
                      {[1, 2, 3, 4, 5, 6].map((num) => (
                        <option key={num} value={num}>
                          Table {num}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteGuest(guest.id)}
                      aria-label={`Remove ${guest.name}`}
                      className="p-2 rounded-lg text-[#8A908A] hover:text-[#B43C3C] hover:bg-[#FDF2F2]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
