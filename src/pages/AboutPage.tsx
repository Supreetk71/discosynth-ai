import { useState } from 'react';
import { ChevronDown, ChevronUp, GraduationCap, Users } from 'lucide-react';

const TEAM_MEMBERS = [
  { name: 'S. Varshitha', roll: 'AP24110010252', role: 'Synthetic Data Architecture & Documentation' },
  { name: 'A. Keerthana', roll: 'AP24110011113', role: 'Rule-Based Classification & Validation' },
  { name: 'K. Supreet', roll: 'AP24110011933', role: 'Full-Stack Engineering & Analytics Dashboard' },
  { name: 'Ch. Varshini', roll: 'AP24110010076', role: 'Model Evaluation Analysis & Presentation Design' },
];

export function AboutPage() {
  const [declarationOpen, setDeclarationOpen] = useState(true);
  const [ackOpen, setAckOpen] = useState(false);

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-5xl mx-auto">
      <div className="pb-6 border-b border-slate-800/80">
        <p className="text-xs text-blue-400 font-medium">Academic Project Attribution</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
          About DiscoSynth AI
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Synthetic Legal Metadata Generation and Document Relevance Classification — developed at
          SRM University-AP as an interactive engineering platform and complete academic report.
        </p>
      </div>

      {/* Institution Details */}
      <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-5">
        <div className="flex items-center gap-2.5">
          <GraduationCap className="w-5 h-5 text-blue-400" />
          <h2 className="font-display text-lg font-semibold text-white">
            Institutional Affiliation
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          {[
            ['Institution', 'SRM University-AP'],
            ['School', 'School of Engineering and Sciences'],
            ['Department', 'Department of Computer Science and Engineering'],
            ['Academic Year', '2026–2027'],
            ['Project Guide / Submitted To', 'Rithvik Konakala'],
            ['Project Title', 'DiscoSynth AI: Synthetic Legal Metadata Generation & Relevance Classification'],
          ].map(([label, value]) => (
            <div
              key={label}
              className="p-4 rounded-lg bg-[#080B12] border border-slate-800/70"
            >
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 font-medium text-slate-100">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Team Members */}
      <div className="p-6 rounded-xl bg-[#0E1420] border border-slate-800/80 space-y-5">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-violet-400" />
          <h2 className="font-display text-lg font-semibold text-white">Project Team</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {TEAM_MEMBERS.map((member, idx) => (
            <div
              key={member.roll}
              className="p-4 rounded-lg bg-[#080B12] border border-slate-800/70 flex items-start justify-between gap-4"
            >
              <div>
                <p className="text-sm font-semibold text-white">
                  {idx + 1}. {member.name}
                </p>
                <p className="text-xs text-slate-400 mt-1">{member.role}</p>
              </div>
              <span className="font-mono text-xs text-blue-300 tabular-nums shrink-0">
                {member.roll}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Expandable Project Declaration */}
      <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
        <button
          type="button"
          onClick={() => setDeclarationOpen((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-800/25 transition-colors cursor-pointer"
        >
          <h2 className="font-display text-base font-semibold text-white">Project Declaration</h2>
          {declarationOpen ? (
            <ChevronUp className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          )}
        </button>
        {declarationOpen && (
          <div className="px-6 pb-6 pt-2 border-t border-slate-800/70 text-sm text-slate-300 leading-relaxed space-y-3">
            <p>
              We hereby declare that the project work entitled{' '}
              <strong className="text-white">
                &ldquo;DiscoSynth AI — Synthetic Legal Metadata Generation and Document Relevance
                Classification&rdquo;
              </strong>{' '}
              submitted to the Department of Computer Science and Engineering, School of
              Engineering and Sciences, SRM University-AP, during the academic year 2026–2027, is a
              record of original academic work carried out under the guidance of{' '}
              <strong className="text-white">Rithvik Konakala</strong>.
            </p>
            <p className="text-xs text-slate-400">
              All datasets produced by this software are strictly synthetic and designed solely for
              academic demonstration. Implemented rule-based classification logic is transparently
              documented and kept distinct from supplied historical evaluation outputs and proposed
              future enhancements.
            </p>
          </div>
        )}
      </div>

      {/* Expandable Acknowledgement */}
      <div className="rounded-xl bg-[#0E1420] border border-slate-800/80 overflow-hidden">
        <button
          type="button"
          onClick={() => setAckOpen((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-800/25 transition-colors cursor-pointer"
        >
          <h2 className="font-display text-base font-semibold text-white">Acknowledgement</h2>
          {ackOpen ? (
            <ChevronUp className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          )}
        </button>
        {ackOpen && (
          <div className="px-6 pb-6 pt-2 border-t border-slate-800/70 text-sm text-slate-300 leading-relaxed space-y-3">
            <p>
              We express our sincere gratitude to our project guide,{' '}
              <strong className="text-white">Rithvik Konakala</strong>, for his continuous
              technical mentorship, critical review of our synthetic data methodology, and emphasis
              on academic honesty regarding rule-generated labels and model evaluation.
            </p>
            <p>
              We also thank the faculty and leadership of the{' '}
              <strong className="text-white">
                Department of Computer Science and Engineering, School of Engineering and Sciences,
                SRM University-AP
              </strong>{' '}
              for providing the academic environment and resources to design and demonstrate
              DiscoSynth AI.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
