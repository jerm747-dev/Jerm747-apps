import { useEffect, useState } from 'react';
import { adminGet, adminPost } from '../api.js';

function Bars({ data, label, valueKey, format }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const ticks = max >= 2 ? [0, Math.round(max / 2), max] : [0, max];
  return (
    <figure className="chart">
      <figcaption>{label}</figcaption>
      <div className="chart-body">
        <div className="chart-axis" aria-hidden="true">{[...ticks].reverse().map((t) => <span key={t}>{t}</span>)}</div>
        <div className="chart-plot" onMouseLeave={() => setHover(null)}>
          {ticks.slice(1).map((t) => <div key={t} className="chart-grid" style={{ bottom: `${(t / max) * 100}%` }} />)}
          {data.map((d, i) => (
            <div key={i} className="chart-col" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0}
              aria-label={`${format(d)}: ${d[valueKey]}`}>
              <div className="chart-bar" style={{ height: `${(d[valueKey] / max) * 100}%` }} />
            </div>
          ))}
          {hover !== null && (
            <div className="chart-tip" style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}>
              <strong>{data[hover][valueKey]}</strong> {format(data[hover])}
              {data[hover].visitors !== undefined && <span>{data[hover].visitors} visitors</span>}
            </div>
          )}
        </div>
      </div>
      <div className="chart-x" aria-hidden="true">
        <span>{format(data[0])}</span><span>{format(data[data.length - 1])}</span>
      </div>
    </figure>
  );
}

function Ranked({ title, items, empty }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <section className="ranked">
      <h3>{title}</h3>
      {items.length === 0 ? <p className="empty">{empty}</p> : (
        <ol>
          {items.map((i) => (
            <li key={i.name}>
              <span className="ranked-name">{i.name}</span>
              <span className="ranked-bar"><span style={{ width: `${(i.count / max) * 100}%` }} /></span>
              <span className="ranked-n">{i.count}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const fmtDay = (d) => new Date(d.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const fmtHour = (d) => {
  const h = Number(d.hour.slice(11, 13));
  return `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
};

export default function Traffic({ pw }) {
  const [site, setSite] = useState('jerm747.dev');
  const [refresh, setRefresh] = useState(0);
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState(null);
  const [settings, setSettings] = useState(null);
  const [msg, setMsg] = useState('');
  const [preview, setPreview] = useState('');
  const [email, setEmail] = useState('');
  const [noCount, setNoCount] = useState(() => { try { return localStorage.getItem('j747-nocount') === '1'; } catch { return false; } });

  useEffect(() => {
    let active = true;
    setStats(null);
    setMsg('');
    adminGet(pw, { action: 'stats', days, site }).then(d => {
      if (!active) return;
      if ((d.stats.site || 'jerm747.dev') !== site) throw new Error('Update the portal API to see this site.');
      setStats(d.stats);
    }).catch(e => { if (active) setMsg(e.message); });
    return () => { active = false; };
  }, [pw, days, site, refresh]);
  useEffect(() => {
    adminGet(pw, { action: 'settings' }).then((d) => { setSettings(d.settings); setEmail(d.settings.report_email || ''); }).catch((e) => setMsg(e.message));
  }, [pw]);

  const setHours = async (h) => {
    try { const d = await adminPost(pw, 'settings', { report_hours: String(h) }); setSettings(d.settings); setMsg(h ? `Reports every ${h} hours.` : 'Reports turned off.'); }
    catch (e) { setMsg(e.message); }
  };
  const saveEmail = async (e) => {
    e.preventDefault();
    try {
      const d = await adminPost(pw, 'settings', { report_email: email.trim() });
      setSettings(d.settings); setEmail(d.settings.report_email || '');
      setMsg(d.settings.report_email ? `Emails will also go to ${d.settings.report_email}.` : 'Extra email removed.');
    } catch (err) { setMsg(err.message); }
  };
  const toggleAdminBox = async () => {
    try { const d = await adminPost(pw, 'settings', { admin_box: settings.admin_box ? '0' : '1' }); setSettings(d.settings); setMsg(`Now sending to ${d.settings.recipients.join(' and ')}.`); }
    catch (e) { setMsg(e.message); }
  };
  const sendNow = async () => {
    try { const d = await adminPost(pw, 'report_test'); setPreview(d.preview); setMsg(d.sent ? `Report sent to ${(d.to || []).join(' and ')}. Check spam if it doesn't show up in a few minutes.` : "The server couldn't send email. Here's what it would say."); }
    catch (e) { setMsg(e.message); }
  };
  const toggleNoCount = () => {
    const next = !noCount;
    setNoCount(next);
    try { next ? localStorage.setItem('j747-nocount', '1') : localStorage.removeItem('j747-nocount'); } catch { /* storage off */ }
  };

  const t = stats?.totals;
  const portal = site === 'jerm747.dev';
  return (
    <div className="traffic">
      <div className="traffic-head" style={{flexWrap: 'wrap', gap: 10}}>
        <label>Site{' '}
          <select value={site} onChange={e => setSite(e.target.value)} style={{font: 'inherit', padding: 8}}>
            {['jerm747.dev', '747heavy.com', '747gp.com'].map(host => <option key={host}>{host}</option>)}
          </select>
        </label>
        <button className="btn" onClick={() => setRefresh(n => n + 1)}>Refresh</button>
        <div className="seg" role="group" aria-label="Date range">
          {[7, 30, 90].map((d) => <button key={d} className={d === days ? 'is-on' : ''} onClick={() => setDays(d)}>{d} days</button>)}
        </div>
      </div>

      {!stats || (stats.site || 'jerm747.dev') !== site ? <p className="empty">{msg || 'Loading traffic…'}</p> : <>
      <dl className="tiles">
        <div><dt>Visitors, last 24 hours</dt><dd>{t.visitors24}</dd></div>
        <div><dt>Page views, last 24 hours</dt><dd>{t.views24}</dd></div>
        <div><dt>Visitors, {days} days</dt><dd>{t.visitors}</dd></div>
        {portal ? <>
          <div><dt>New requests</dt><dd>{t.requests}</dd></div>
          <div><dt>Waiting on your reply</dt><dd>{t.waiting}</dd></div>
        </> : <>
          <div><dt>Views, {days} days</dt><dd>{t.views}</dd></div>
          <div><dt>{site === '747gp.com' ? 'Race and proving page loads' : 'Game link clicks'}</dt><dd>{t.launches}</dd></div>
        </>}
      </dl>

      <div className="charts">
        <Bars data={stats.daily} valueKey="views" label={`Page views per day, last ${days} days`} format={fmtDay} />
        <Bars data={stats.hourly} valueKey="views" label="Traffic by hour, last 24 hours" format={fmtHour} />
      </div>

      <div className="ranked-grid">
        <Ranked title="Top pages" items={stats.pages} empty="No visits yet." />
        <Ranked title="Came from" items={stats.referrers} empty="No outside links yet. Direct visits don't show here." />
        <Ranked title="Devices" items={stats.devices} empty="No visits yet." />
        <Ranked title="Browsers" items={stats.browsers} empty="No visits yet." />
      </div>

      </>}
      {!portal && <p><a href={`https://${site}/traffic-settings.html`} target="_blank" rel="noreferrer">Count or exclude my visits on {site} ↗</a></p>}
      <section className="admin-block report-settings">
        <h3>Email report · all three sites</h3>
        <p>A traffic summary sent to {settings ? settings.recipients.join(' and ') : 'admin@jerm747.dev'}. {settings?.last_report && `Last sent ${new Date(settings.last_report).toLocaleString()}.`}</p>
        <div className="seg" role="group" aria-label="Report frequency">
          {[[12, 'Every 12 hours'], [24, 'Every 24 hours'], [0, 'Off']].map(([h, l]) => (
            <button key={h} className={settings?.report_hours === h ? 'is-on' : ''} onClick={() => setHours(h)}>{l}</button>
          ))}
        </div>
        <form className="report-email" onSubmit={saveEmail}>
          <label htmlFor="report-email">Also send to</label>
          <div className="report-email-row">
            <input id="report-email" type="email" placeholder="you@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <button className="btn btn-ghost" type="submit">Save</button>
          </div>
        </form>
        {settings?.report_email && (
          <label className="check" style={{ marginTop: 10 }}>
            <input type="checkbox" checked={!!settings.admin_box} onChange={toggleAdminBox} />
            <span>Keep sending to {settings.admin_email} too</span>
          </label>
        )}
        <div className="btn-row" style={{ marginTop: 12 }}>
          <button className="btn btn-ghost" onClick={sendNow}>Send a report now</button>
        </div>
        {settings && (
          <details className="cron">
            <summary>Make reports arrive on time (cPanel cron job)</summary>
            <p>Reports also go out on the first visit after one is due. For exact timing, add a cron job in cPanel → Cron Jobs, set to run once an hour, with this command:</p>
            <code>{settings.cron_command}</code>
            <p>Or use this private link with an outside cron service:</p>
            <code>{settings.cron_url}</code>
          </details>
        )}
        {preview && <pre className="report-preview">{preview}</pre>}
        <label className="check" style={{ marginTop: 12 }}>
          <input type="checkbox" checked={noCount} onChange={toggleNoCount} />
          <span>Don't count my visits on jerm747.dev in this browser</span>
        </label>
        {msg && <p className="admin-msg" role="status">{msg}</p>}
      </section>
      <p className="traffic-note">No cookies. Visitors are counted with a hash that resets daily, so nobody is tracked across days and project keys never appear in these numbers.</p>
    </div>
  );
}
