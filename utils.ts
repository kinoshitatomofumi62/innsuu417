import 'katex/dist/katex.min.css';
import { InlineMath } from 'react-katex';
import { cn } from '../lib/utils';

interface MathRendererProps {
  latex: string;
  className?: string;
}

export const MathRenderer = ({ latex, className }: MathRendererProps) => {
  return (
    <div className={cn("text-xl md:text-2xl lg:text-3xl neon-text py-1 tracking-wider min-h-[40px] flex items-center justify-center", className)}>
        <InlineMath math={latex} />
    </div>
  );
};
