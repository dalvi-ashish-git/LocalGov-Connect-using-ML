import { useEffect, useState } from 'react';
import supabase from '../utils/supabaseClient';
import categories from '../utils/selectCategories';

function Services() {
  const [services, setServices] = useState([]);

  useEffect(() => {
    // Currently, services are derived from categories; in future this can be a table
    setServices(categories.map((c, i) => ({ id: i, name: c })));
  }, []);

  return (
    <div style={{ padding: 16 }}>
      <h2>City Services</h2>
      <md-list>
        {services.map(s => (
          <md-list-item key={s.id}>
            <div slot="headline">{s.name}</div>
            <div slot="supporting-text">Request handling, status, and SLA for {s.name} issues.</div>
            <md-icon slot="end">chevron_right</md-icon>
          </md-list-item>
        ))}
      </md-list>
    </div>
  );
}

export default Services;
