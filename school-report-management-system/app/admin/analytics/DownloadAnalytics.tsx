'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';

interface DownloadAnalyticsProps {
  school: string;
  classId: string;
  yearId: string;
  termNo: number;
  subjectId: string;
  passing: number;
  statCards: { label: string; value: string }[];
  subjectData: { name: string; average: number }[];
  passFailData: { name: string; value: number; color: string }[];
  trendData: { label: string; average: number }[];
  ranked: { name: string; average: number }[];
  passPercent: number;
  classAverage: number;
}

export function DownloadAnalytics({ school, classId, yearId, termNo, subjectId, passing, statCards, subjectData, passFailData, trendData, ranked, passPercent, classAverage }: DownloadAnalyticsProps) {
  const [downloading, setDownloading] = useState(false);

  const csvLines: string[] = [];
  csvLines.push('SOVIC Report Card System - Academic Analytics Export');
  csvLines.push(`School: ${school}`);
  csvLines.push(`Class: ${classId || 'All classes'}`);
  csvLines.push(`Academic Year: ${yearId || 'All years'}`);
  csvLines.push(`Term: ${termNo}`);
  csvLines.push(`Subject: ${subjectId || 'All subjects'}`);
  csvLines.push(`Passing average: ${passing}/20`);
  csvLines.push('');

  csvLines.push('Summary');
  csvLines.push('Metric,Value');
  for (const s of statCards) csvLines.push(`${s.label},${s.value}`);
  csvLines.push('');

  csvLines.push('Subject Performance');
  csvLines.push('Subject,Average /20');
  for (const s of subjectData) csvLines.push(`${s.name},${s.average.toFixed(2)}`);
  csvLines.push('');

  csvLines.push('Pass / Fail Outcome');
  csvLines.push('Outcome,Count');
  for (const p of passFailData) csvLines.push(`${p.name},${p.value}`);
  csvLines.push('');

  csvLines.push('Performance Trend');
  csvLines.push('Label,Average /20');
  for (const t of trendData) csvLines.push(`${t.label},${t.average.toFixed(2)}`);
  csvLines.push('');

  csvLines.push('Top Performing Students');
  csvLines.push('Student,Average /20');
  for (const r of ranked.slice(0, 5)) csvLines.push(`${r.name},${r.average.toFixed(2)}`);
  csvLines.push('');

  csvLines.push(`Students Needing Support (< ${passing}/20)`);
  csvLines.push('Student,Average /20');
  for (const r of [...ranked].reverse().filter((r) => r.average < passing).slice(0, 5)) csvLines.push(`${r.name},${r.average.toFixed(2)}`);

  const csvContent = csvLines.join('\n');

  const handleDownload = () => {
    setDownloading(true);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sovic-analytics-${yearId || 'all'}-term${termNo}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloading(false);
  };

  return (
    <section className="card animate-in">
      <div className="card-body flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-slate-800">Download analysis</p>
          <p className="text-xs text-slate-500">Export the current analytics selection as CSV</p>
        </div>
        <button onClick={handleDownload} disabled={downloading} className="btn btn-outline flex items-center gap-2">
          <Download className="h-4 w-4" aria-hidden="true" />
          {downloading ? 'Downloading...' : 'Download CSV'}
        </button>
      </div>
    </section>
  );
}
