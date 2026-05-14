import { Notificacao } from '../../models/Notificacao.js';

export class NotificacaoController {
  static async list(req, res) {
    try {
      const { login } = req.session.user;
      const notifications = await Notificacao.listUnread(login);
      res.json(notifications);
    } catch (error) {
      console.error('Error listing notifications:', error);
      res.status(500).json({ error: 'Failed to list notifications' });
    }
  }

  static async markAsRead(req, res) {
    try {
      const { login } = req.session.user;
      await Notificacao.markAsRead(login);
      res.json({ success: true });
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      res.status(500).json({ error: 'Failed to mark as read' });
    }
  }

  static async dismiss(req, res) {
    try {
      const { login } = req.session.user;
      const { id } = req.params;
      const success = await Notificacao.dismiss(login, id);
      
      if (!success) {
        if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
          return res.status(404).json({ error: 'Notification not found' });
        }
        return res.redirect('/');
      }
      
      if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
        return res.json({ success: true });
      }

      const referer = req.get('referer') || '/';
      const target = referer.includes('?')
        ? `${referer}&notifications=open`
        : `${referer}?notifications=open`;

      return res.redirect(target);
    } catch (error) {
      console.error('Error dismissing notification:', error);
      if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
        return res.status(500).json({ error: 'Failed to dismiss notification' });
      }
      return res.redirect('/');
    }
  }

  static async dismissAdmin(req, res) {
    try {
      const { dismiss_admin_notificacao, dismiss_admin_total } = req.body;
      const key = String(dismiss_admin_notificacao || '').trim();
      const total = Math.max(0, parseInt(dismiss_admin_total, 10) || 0);

      if (!key) {
        return res.status(400).json({ error: 'Missing notification key' });
      }

      if (!req.session.admin_notif_hidden || typeof req.session.admin_notif_hidden !== 'object') {
        req.session.admin_notif_hidden = {};
      }

      req.session.admin_notif_hidden[key] = total;

      const referer = req.get('referer') || '/';
      const target = referer.includes('?')
        ? `${referer}&notifications=open`
        : `${referer}?notifications=open`;

      return res.redirect(target);
    } catch (error) {
      console.error('Error dismissing admin notification:', error);
      return res.status(500).json({ error: 'Failed to dismiss admin notification' });
    }
  }
}
