import React, { useState } from 'react';
import { X, Plus, Info, Clock } from 'lucide-react';
import { Medication, DosageType, TimeBlock } from '../types';

interface AddMedicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (medication: Omit<Medication, 'id'>) => void;
}

export const AddMedicationModal: React.FC<AddMedicationModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [dosageType, setDosageType] = useState<DosageType>('tablet');
  const [timeBlock, setTimeBlock] = useState<TimeBlock>('Morning');
  const [scheduledTime, setScheduledTime] = useState('08:00 AM');
  const [contextTag, setContextTag] = useState<Medication['contextTag']>('After Food');
  const [instructions, setInstructions] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !dosage.trim()) {
      alert('Please fill out the medication name and dosage.');
      return;
    }

    onAdd({
      name: name.trim(),
      dosage: dosage.trim(),
      dosageType,
      timeBlock,
      scheduledTime,
      contextTag,
      instructions: instructions.trim() || undefined,
      isCustom: true,
    });

    // Reset Form
    setName('');
    setDosage('');
    setDosageType('tablet');
    setTimeBlock('Morning');
    setScheduledTime('08:00 AM');
    setContextTag('After Food');
    setInstructions('');
    onClose();
  };

  const dosageTypes: { value: DosageType; label: string }[] = [
    { value: 'tablet', label: 'Tablet 💊' },
    { value: 'pill', label: 'Pill 🔴' },
    { value: 'capsule', label: 'Capsule 💊' },
    { value: 'liquid', label: 'Liquid 🧪' },
    { value: 'syringe', label: 'Syringe 💉' },
    { value: 'inhaler', label: 'Inhaler 💨' },
    { value: 'drops', label: 'Drops 💧' },
    { value: 'powder', label: 'Powder ❄️' },
  ];

  const contextTags: Medication['contextTag'][] = [
    'Before Food',
    'After Food',
    'With Food',
    'Empty Stomach',
    'Anytime'
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" id="add-medication-modal">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" 
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4 text-center">
        <div className="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg border border-slate-100">
          
          {/* Header */}
          <div className="bg-slate-50 px-6 py-4 flex items-center justify-between border-b border-slate-100">
            <div>
              <h3 className="text-lg font-semibold font-display text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                Add Medication
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Integrate a new dose into your schedule.</p>
            </div>
            <button 
              id="close-modal-btn"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 hover:bg-slate-200/50 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Med Name */}
            <div>
              <label className="block text-xs font-medium text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="med-name-input">
                Medication Name *
              </label>
              <input
                id="med-name-input"
                type="text"
                required
                placeholder="e.g., Ibuprofen, Lipitor"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 placeholder:text-slate-400 transition-all font-sans"
              />
            </div>

            {/* Dosage & Type */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="dosage-input">
                  Dosage *
                </label>
                <input
                  id="dosage-input"
                  type="text"
                  required
                  placeholder="e.g., 1 Tablet, 5ml"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 placeholder:text-slate-400 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="dosage-type-select">
                  Dosage Type
                </label>
                <select
                  id="dosage-type-select"
                  value={dosageType}
                  onChange={(e) => setDosageType(e.target.value as DosageType)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 transition-all"
                >
                  {dosageTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Time Block & Target Time */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="time-block-select">
                  Schedule Block
                </label>
                <select
                  id="time-block-select"
                  value={timeBlock}
                  onChange={(e) => setTimeBlock(e.target.value as TimeBlock)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 transition-all"
                >
                  <option value="Morning">Morning (Sun ☀️)</option>
                  <option value="Afternoon">Afternoon (Noon 🌤️)</option>
                  <option value="Evening">Evening (Sunset 🌅)</option>
                  <option value="Night">Night (Moon 🌙)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="time-input">
                  Scheduled Time
                </label>
                <div className="relative">
                  <input
                    id="time-input"
                    type="text"
                    placeholder="e.g., 08:30 AM"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 placeholder:text-slate-400 transition-all font-mono"
                  />
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>
            </div>

            {/* Context / Food Tag */}
            <div>
              <label className="block text-xs font-medium text-slate-700 uppercase tracking-wider mb-1.5">
                Food / Context Intake
              </label>
              <div className="flex flex-wrap gap-2">
                {contextTags.map((tag) => {
                  const isActive = contextTag === tag;
                  return (
                    <button
                      id={`context-tag-btn-${tag.replace(/\s+/g, '-').toLowerCase()}`}
                      key={tag}
                      type="button"
                      onClick={() => setContextTag(tag)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-200 ${
                        isActive
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Instructions */}
            <div>
              <label className="block text-xs font-medium text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="instructions-input">
                Special Instructions (Optional)
              </label>
              <textarea
                id="instructions-input"
                rows={2}
                placeholder="e.g., Do not chew. Avoid grapefruit juice. Drink with a full glass of water."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 placeholder:text-slate-400 transition-all"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                id="modal-cancel-btn"
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                id="modal-submit-btn"
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-sm hover:shadow-md transition-all flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Add to Schedule
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
