import { cn } from "../lib/utils";

interface KeypadProps {
  onInput: (char: string) => void;
  onDelete: () => void;
  onEnter: () => void;
}

export const Keypad = ({ onInput, onDelete, onEnter }: KeypadProps) => {
  const keys = [
    '7', '8', '9',
    '4', '5', '6',
    '1', '2', '3',
    '-', '0', '+',
    'DEL', 'OK'
  ];

  return (
    <div className="grid grid-cols-3 gap-1 w-full max-w-[240px] mx-auto mt-4 select-none">
      {keys.map(k => (
        <button
          key={k}
          onClick={(e) => {
            e.preventDefault();
            if (k === 'DEL') onDelete();
            else if (k === 'OK') onEnter();
            else onInput(k);
          }}
          className={cn(
            "h-10 rounded-md border-b-4 font-bold text-sm sm:text-base transition-all active:border-b-0 active:translate-y-1",
            k === 'OK' && "bg-cyan-900 border-cyan-700 text-cyan-100 col-span-2 shadow-[0_0_8px_rgba(8,145,178,0.6)] hover:bg-cyan-800",
            k === 'DEL' && "bg-red-900 border-red-700 text-red-100 hover:bg-red-800",
            !['OK', 'DEL'].includes(k) && "bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700"
          )}
        >
          {k}
        </button>
      ))}
    </div>
  );
};
