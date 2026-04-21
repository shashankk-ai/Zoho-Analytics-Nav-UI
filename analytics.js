/**
 * Zoho Analytics Navigator — Click Analytics
 *
 * Every navigation event calls track(). It:
 *   1. Logs a structured object to the console.
 *   2. Calls window.getAnalytics().track() if the host page provides it.
 *      Falls back silently if the method is absent.
 */

const ZohoAnalytics = (() => {
  const SESSION_KEY = 'zan_session_id';

  function getSessionId() {
    let sid = sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = 'zan_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  }

  /**
   * track — fire a navigation or interaction event
   *
   * @param {string} eventName   - e.g. 'node_selected', 'leaf_opened', 'back_clicked', 'start_over'
   * @param {object} payload     - arbitrary key/value pairs describing the event
   */
  function track(eventName, payload = {}) {
    const event = {
      event: eventName,
      sessionId: getSessionId(),
      timestamp: new Date().toISOString(),
      ...payload,
    };

    // 1. Console log (always)
    console.log('[ZohoNavigator]', event);

    // 2. Host-page analytics (optional)
    try {
      const ga = typeof window.getAnalytics === 'function' ? window.getAnalytics() : null;
      if (ga && typeof ga.track === 'function') {
        ga.track(eventName, event);
      }
    } catch (err) {
      // Never let analytics errors break the UI
      console.warn('[ZohoNavigator] analytics error:', err);
    }
  }

  /**
   * Convenience helpers used by ZohoNavigator.jsx
   */
  function nodeSelected({ nodeId, label, depth, code }) {
    track('node_selected', { nodeId, label, depth, code });
  }

  function leafOpened({ nodeId, label, url, tags }) {
    track('leaf_opened', { nodeId, label, url, tags });
  }

  function backClicked({ fromNodeId, depth }) {
    track('back_clicked', { fromNodeId, depth });
  }

  function startOver() {
    track('start_over', {});
  }

  return { track, nodeSelected, leafOpened, backClicked, startOver };
})();

// Make available globally for inline script usage and for ZohoNavigator.jsx (via window)
window.ZohoAnalytics = ZohoAnalytics;
