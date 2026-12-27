function RequirementChart({ confirmedCount = 0, unclearCount = 0, missingCount = 0, questions = [] }) {
  const requirementSeries = [
    { key: 'confirmed', label: 'Confirmed', count: confirmedCount, color: '#2e6a4b' },
    { key: 'unclear', label: 'Unclear', count: unclearCount, color: '#b87a24' },
    { key: 'missing', label: 'Missing', count: missingCount, color: '#b85332' },
  ];

  const totalRequirements = confirmedCount + unclearCount + missingCount;

  // SVG donut geometry
  const size = 148;
  const center = size / 2;
  const radius = 52;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const donutSegments = requirementSeries
    .filter((item) => item.count > 0)
    .map((item) => {
      const fraction = item.count / totalRequirements;
      const segmentLength = fraction * circumference;
      const segment = {
        ...item,
        dashArray: `${segmentLength} ${circumference - segmentLength}`,
        dashOffset: -cumulativeOffset,
      };
      cumulativeOffset += segmentLength;
      return segment;
    });

  // Compute priority counts dynamically from questions
  const priorityCounts = questions.reduce(
    (acc, question) => {
      const level = String(question?.priority || '').toLowerCase();
      if (level === 'high') acc.high += 1;
      else if (level === 'medium') acc.medium += 1;
      else if (level === 'low') acc.low += 1;
      return acc;
    },
    { high: 0, medium: 0, low: 0 }
  );

  const prioritySeries = [
    { key: 'high', label: 'High priority', count: priorityCounts.high, color: '#b85332' },
    { key: 'medium', label: 'Medium priority', count: priorityCounts.medium, color: '#b87a24' },
    { key: 'low', label: 'Low priority', count: priorityCounts.low, color: '#8a8277' },
  ];

  const totalDecisions = priorityCounts.high + priorityCounts.medium + priorityCounts.low;
  const maxPriorityCount = Math.max(
    priorityCounts.high,
    priorityCounts.medium,
    priorityCounts.low,
    1
  );

  return (
    <section className="analysis-section" aria-labelledby="visualisations-heading">
      <div className="section-header">
        <div>
          <h2 id="visualisations-heading" className="section-title">
            Requirement Breakdown
          </h2>
          <p className="section-subtitle">
            Distribution of requirement clarity and unresolved client decisions.
          </p>
        </div>
      </div>

      <div className="charts-grid">
        {/* Chart 1: Requirement Clarity Donut Chart */}
        <figure className="chart-card">
          <figcaption className="chart-card-title">
            Requirements by Status
          </figcaption>

          {totalRequirements === 0 ? (
            <div className="chart-empty">
              No requirements data available yet.
            </div>
          ) : (
            <div className="donut-layout">
              <div className="donut-svg-wrap">
                <svg
                  width={size}
                  height={size}
                  viewBox={`0 0 ${size} ${size}`}
                  role="img"
                  aria-label={`Donut chart: ${confirmedCount} Confirmed, ${unclearCount} Unclear, ${missingCount} Missing`}
                >
                  {/* Base track */}
                  <circle
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke="#ede7dd"
                    strokeWidth={strokeWidth}
                  />
                  {/* Data segments */}
                  <g transform={`rotate(-90 ${center} ${center})`}>
                    {donutSegments.map((segment) => (
                      <circle
                        key={segment.key}
                        cx={center}
                        cy={center}
                        r={radius}
                        fill="none"
                        stroke={segment.color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={segment.dashArray}
                        strokeDashoffset={segment.dashOffset}
                      />
                    ))}
                  </g>
                  {/* Center total */}
                  <text
                    x={center}
                    y={center - 3}
                    textAnchor="middle"
                    className="donut-center-value"
                  >
                    {totalRequirements}
                  </text>
                  <text
                    x={center}
                    y={center + 16}
                    textAnchor="middle"
                    className="donut-center-label"
                  >
                    {totalRequirements === 1 ? 'item' : 'items'}
                  </text>
                </svg>
              </div>

              <ul className="chart-legend" aria-label="Requirement status legend">
                {requirementSeries.map((item) => {
                  const percent = Math.round((item.count / totalRequirements) * 100);
                  return (
                    <li key={item.key} className="legend-row">
                      <span
                        className="legend-swatch"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="legend-row-label">{item.label}</span>
                      <span className="legend-row-value">
                        {item.count}
                        <span className="legend-row-pct"> ({percent}%)</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </figure>

        {/* Chart 2: Unresolved Decisions Horizontal Bar Chart */}
        <figure className="chart-card">
          <div className="chart-card-head">
            <figcaption className="chart-card-title">
              Unresolved Decisions by Priority
            </figcaption>
            {totalDecisions > 0 && (
              <span className="meta-text">
                {totalDecisions} {totalDecisions === 1 ? 'question' : 'questions'}
              </span>
            )}
          </div>

          {totalDecisions === 0 ? (
            <div className="chart-empty">
              No unresolved client questions recorded.
            </div>
          ) : (
            <div
              className="bar-chart"
              role="img"
              aria-label={`Priority breakdown: ${priorityCounts.high} High, ${priorityCounts.medium} Medium, ${priorityCounts.low} Low`}
            >
              {prioritySeries.map((item) => {
                const widthPercent = (item.count / maxPriorityCount) * 100;
                return (
                  <div key={item.key} className="bar-row">
                    <div className="bar-row-meta">
                      <span className="bar-label">{item.label}</span>
                      <span className="bar-count">{item.count}</span>
                    </div>
                    <div className="bar-track" aria-hidden="true">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${widthPercent}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </figure>
      </div>
    </section>
  );
}

export default RequirementChart;
