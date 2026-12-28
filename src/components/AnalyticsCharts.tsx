import { useEffect, useRef } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export function MonthlyComplaintsChart({
  data,
}: {
  data: Array<{ month: string; total: number; resolved: number; pending: number }>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: data.map((d) => d.month),
        datasets: [
          {
            label: 'Total Reported',
            data: data.map((d) => d.total),
            backgroundColor: '#173B57',
            borderRadius: 6,
            maxBarThickness: 28,
          },
          {
            label: 'Resolved',
            data: data.map((d) => d.resolved),
            backgroundColor: '#159A91',
            borderRadius: 6,
            maxBarThickness: 28,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            align: 'start',
            labels: {
              boxWidth: 12,
              boxHeight: 12,
              usePointStyle: true,
              pointStyle: 'rectRounded',
              color: '#475569',
              font: { family: 'DM Sans, sans-serif', size: 12 },
            },
          },
          tooltip: {
            backgroundColor: '#173B57',
            titleFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12 },
            bodyFont: { family: 'IBM Plex Mono, monospace', size: 12 },
            padding: 10,
            cornerRadius: 8,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#64748B', font: { family: 'DM Sans, sans-serif', size: 12 } },
          },
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: '#64748B',
              font: { family: 'IBM Plex Mono, monospace', size: 12 },
            },
            grid: { color: '#E2E8F0' },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

export function CategoryBreakdownChart({
  data,
}: {
  data: Array<{ category: string; count: number; resolved: number }>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const active = data.filter((d) => d.count > 0);
    const items = active.length > 0 ? active : data.slice(0, 6);

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: items.map((d) => d.category),
        datasets: [
          {
            label: 'Complaints',
            data: items.map((d) => d.count),
            backgroundColor: '#173B57',
            borderRadius: 6,
            maxBarThickness: 22,
          },
          {
            label: 'Resolved',
            data: items.map((d) => d.resolved),
            backgroundColor: '#159A91',
            borderRadius: 6,
            maxBarThickness: 22,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            align: 'start',
            labels: {
              boxWidth: 12,
              boxHeight: 12,
              usePointStyle: true,
              pointStyle: 'rectRounded',
              color: '#475569',
              font: { family: 'DM Sans, sans-serif', size: 12 },
            },
          },
          tooltip: {
            backgroundColor: '#173B57',
            titleFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12 },
            bodyFont: { family: 'IBM Plex Mono, monospace', size: 12 },
            padding: 10,
            cornerRadius: 8,
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: '#64748B',
              font: { family: 'IBM Plex Mono, monospace', size: 12 },
            },
            grid: { color: '#E2E8F0' },
          },
          y: {
            grid: { display: false },
            ticks: { color: '#334155', font: { family: 'DM Sans, sans-serif', size: 12 } },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}
