const session = require('express-session');
const supabase = require('./supabase');

class SupabaseSessionStore extends session.Store {
  async get(sid, callback) {
    try {
      const { data, error } = await supabase
        .from('gatewayhill_sessions')
        .select('session_data, expires_at')
        .eq('session_id', sid)
        .maybeSingle();

      if (error) throw error;

      if (!data) return callback(null, null);

      if (new Date(data.expires_at).getTime() <= Date.now()) {
        await this.destroy(sid);
        return callback(null, null);
      }

      callback(null, data.session_data);
    } catch (error) {
      callback(error);
    }
  }

  async set(sid, sess, callback) {
    try {
      const expiresAt = sess.cookie?.expires
        ? new Date(sess.cookie.expires)
        : new Date(Date.now() + (sess.cookie?.maxAge || 86400000));

      const { error } = await supabase
        .from('gatewayhill_sessions')
        .upsert({
          session_id: sid,
          session_data: sess,
          expires_at: expiresAt.toISOString(),
        });

      if (error) throw error;

      if (callback) callback(null);
    } catch (error) {
      if (callback) callback(error);
    }
  }

  async destroy(sid, callback) {
    try {
      const { error } = await supabase
        .from('gatewayhill_sessions')
        .delete()
        .eq('session_id', sid);

      if (error) throw error;

      if (callback) callback(null);
    } catch (error) {
      if (callback) callback(error);
    }
  }

  touch(sid, sess, callback) {
    this.set(sid, sess, callback);
  }
}

module.exports = SupabaseSessionStore;