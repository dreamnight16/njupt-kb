'use client';

import {
  FileText,
  Presentation,
  PenTool,
  BookOpen,
  FlaskConical,
  Book,
  Code,
  File,
  FileTextIcon,
} from 'lucide-react';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  FileText: FileTextIcon,
  Presentation,
  PenTool,
  BookOpen,
  FlaskConical,
  Book,
  Code,
  File,
};

export function ResourceTypeIcon({
  iconName,
  size = 'md',
}: {
  type: string;
  iconName?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const IconComponent = iconMap[iconName || 'File'] || File;
  return (
    <span className={['kb-type-icon', size === 'lg' ? 'kb-type-icon--lg' : ''].filter(Boolean).join(' ')}>
      <IconComponent aria-hidden="true" />
    </span>
  );
}
