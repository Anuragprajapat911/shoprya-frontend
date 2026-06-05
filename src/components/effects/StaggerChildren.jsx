import React from 'react';

export default function StaggerChildren({ children, className = '' }) {
  return (
    <div className={`stagger-wrapper ${className}`.trim()}>
      {React.Children.map(children, (child, idx) => {
        if (!React.isValidElement(child)) return child;
        const staggerClass = `stagger-${Math.min(idx + 1, 8)}`;
        return React.cloneElement(child, {
          className: `${child.props.className || ''} ${staggerClass}`.trim(),
        });
      })}
    </div>
  );
}
