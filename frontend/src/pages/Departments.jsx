import { useEffect, useState } from 'react';
import officialManager from '../services/officialManager';

function Departments() {
  const [officials, setOfficials] = useState([]);

  useEffect(() => {
    officialManager.getOfficialsList().then(setOfficials).catch(console.warn);
  }, []);

  return (
    <div style={{ padding: 16 }}>
      <h2>Departments & Officials</h2>
      <md-list>
        {officials.map(o => (
          <md-list-item key={o.id}>
            <div slot="headline">{o.full_name}</div>
            <div slot="overline">{o.administrative_unit_name}</div>
            <div slot="supporting-text">{o.designation}</div>
            <md-icon slot="end">chevron_right</md-icon>
          </md-list-item>
        ))}
      </md-list>
    </div>
  );
}

export default Departments;
