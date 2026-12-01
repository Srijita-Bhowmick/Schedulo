import { Request, Response } from 'express';
import { db } from '../db/db.js';

export class AlertController {
  static getAlerts(req: Request, res: Response): void {
    try {
      const { batchId, teacherId } = req.query;
      let query = `
        SELECT
          id, title, message,
          teacher_id as teacherId, batch_id as batchId, subject_id as subjectId,
          old_day as oldDay, old_period as oldPeriod, new_day as newDay,
          new_period as newPeriod, new_room_id as newRoomId, target_role as targetRole,
          valid_for_week as validForWeek, created_at as createdAt, is_read as isRead
        FROM schedule_alerts
        ORDER BY created_at DESC LIMIT 50
      `;
      let params: unknown[] = [];

      if (batchId) {
        query = `
          SELECT
            id, title, message,
            teacher_id as teacherId, batch_id as batchId, subject_id as subjectId,
            old_day as oldDay, old_period as oldPeriod, new_day as newDay,
            new_period as newPeriod, new_room_id as newRoomId, target_role as targetRole,
            valid_for_week as validForWeek, created_at as createdAt, is_read as isRead
          FROM schedule_alerts
          WHERE batch_id = ?
          ORDER BY created_at DESC LIMIT 50
        `;
        params = [batchId];
      } else if (teacherId) {
        query = `
          SELECT
            id, title, message,
            teacher_id as teacherId, batch_id as batchId, subject_id as subjectId,
            old_day as oldDay, old_period as oldPeriod, new_day as newDay,
            new_period as newPeriod, new_room_id as newRoomId, target_role as targetRole,
            valid_for_week as validForWeek, created_at as createdAt, is_read as isRead
          FROM schedule_alerts
          WHERE teacher_id = ?
          ORDER BY created_at DESC LIMIT 50
        `;
        params = [teacherId];
      }

      const rows = db.prepare(query).all(...params);
      res.json({ alerts: rows });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error fetching alerts' });
    }
  }

  static markRead(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      db.prepare('UPDATE schedule_alerts SET is_read = 1 WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error marking alert as read' });
    }
  }

  static clearAll(req: Request, res: Response): void {
    try {
      db.prepare('DELETE FROM schedule_alerts').run();
      res.json({ success: true, message: 'All alerts cleared' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Error clearing alerts' });
    }
  }
}
