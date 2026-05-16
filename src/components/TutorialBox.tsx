import React from 'react';
import { useTutorial } from '../hooks/useTutorial';
import { HelpCircle, X, ChevronDown } from 'lucide-react';

interface Props {
  pageKey: string;
  children: React.ReactNode;
}

export function TutorialBox({ pageKey, children }: Props) {
  const { hidden, toggle } = useTutorial(pageKey);

  if (hidden) {
    return (
      <button
        onClick={toggle}
        className="flex items-center gap-1 text-xs text-gray-400 hover:text-blue-500 mb-2 no-print"
      >
        <HelpCircle size={14} />
        <span>도움말 보기</span>
        <ChevronDown size={12} />
      </button>
    );
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3 text-sm text-blue-800 relative no-print">
      <button
        onClick={toggle}
        className="absolute top-2 right-2 text-blue-400 hover:text-blue-700"
        title="닫기"
      >
        <X size={14} />
      </button>
      {children}
    </div>
  );
}
