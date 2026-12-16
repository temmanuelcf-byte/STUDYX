/**
 * Prévision des échéances (histogramme SVG pur, aucune dépendance).
 */
import React from 'react';
import type { ForecastDay } from '../../core/srs/types';

interface Props {
  days: ForecastDay[];
  height?: number;
}

export function ForecastChart({ days, height = 140 }: Props) {
  if (!days.length) return null;
  const max = Math.max(1, ...days.map((day) => day.count));
  const barWidth = 100 / days.length;
  const toY = (count: number) => (height - 26) * (1 - count / max);

  return (
    <figure className="srs-forecast">
      <svg
        viewBox={`0 0 300 ${height}`}
        role="img"
        aria-label={`Prévision des révisions sur ${days.length} jours : ${days
          .map((day) => `${day.key} : ${day.count}`)
          .join(', ')}`}
        preserveAspectRatio="none"
        className="srs-forecast-svg"
      >
        {days.map((day, index) => {
          const x = index * barWidth * 3;
          const w = barWidth * 3 - 1.2;
          const barHeight = Math.max(day.count > 0 ? 3 : 0, (height - 26) * (day.count / max));
          const y = height - 20 - barHeight;
          return (
            <g key={day.key}>
              <rect
                x={x + 1}
                y={y}
                width={w}
                height={barHeight}
                rx={2}
                className={day.isToday ? 'srs-forecast-bar-today' : 'srs-forecast-bar'}
              >
                <title>{`${day.key} : ${day.count} carte(s)`}</title>
              </rect>
              {day.count > 0 ? (
                <text
                  x={x + 1 + w / 2}
                  y={y - 4}
                  textAnchor="middle"
                  fontSize="9"
                  className="srs-forecast-value"
                >
                  {day.count}
                </text>
              ) : null}
              {index % 2 === 0 ? (
                <text
                  x={x + 1 + w / 2}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="8"
                  className="srs-forecast-tick"
                >
                  {day.key.slice(8)}/{day.key.slice(5, 7)}
                </text>
              ) : null}
            </g>
          );
        })}
        <line x1="0" y1={height - 20} x2="300" y2={height - 20} className="srs-forecast-axis" />
      </svg>
      <figcaption className="srs-forecast-caption">
        Échéances par jour (aujourd’hui inclus) — le pic de demain vient des étapes
        d’apprentissage et des révisions dues.
      </figcaption>
    </figure>
  );
}

export default ForecastChart;
