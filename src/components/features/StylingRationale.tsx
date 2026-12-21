import React from 'react';

interface StylingRationaleProps {
  label?: string;
  text: string;
}

export const StylingRationale: React.FC<StylingRationaleProps> = ({
  label = 'Why this works together',
  text,
}) => (
  <section
    data-testid="styling-rationale"
    className="rounded-[2px] border-l-2 border-burgundy bg-gray-50 p-xl"
  >
    <h4 className="m-0 mb-3 text-label font-semibold uppercase tracking-[0.08em] text-gray-600">
      {label}
    </h4>
    <p className="m-0 text-[14px] leading-[1.6] text-gray-900">{text}</p>
  </section>
);

export default StylingRationale;
