import InteractiveParcelMap from './InteractiveParcelMap';

const MockMap = ({ className = '', ...props }) => {
  return <InteractiveParcelMap className={className} {...props} />;
};

export default MockMap;
