import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { query, connectToDatabase, testConnection, isConnected, disconnect } from "./db";
import { generateToken, hashPassword, comparePassword, authMiddleware, requireRole, type AuthRequest } from "./auth";

let io: SocketIOServer;

function emitUpdate(event: string, data: any, branchId?: number) {
  if (io) {
    if (branchId) {
      io.to(`branch-${branchId}`).emit(event, data);
    }
    io.emit(event, data);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join-branch", (branchId: number) => {
      socket.join(`branch-${branchId}`);
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", dbConnected: isConnected() });
  });

  app.post("/api/db/test", async (req, res) => {
    try {
      const { server, database, user, password } = req.body;
      const result = await testConnection({ server, database, user, password });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  app.post("/api/db/connect", async (req, res) => {
    try {
      const { server, database, user, password } = req.body;
      const success = await connectToDatabase({ server, database, user, password });
      if (success) {
        res.json({ success: true, message: "Connected successfully" });
      } else {
        res.status(400).json({ success: false, message: "Connection failed" });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  app.get("/api/db/status", (_req, res) => {
    res.json({ connected: isConnected() });
  });

  app.post("/api/db/disconnect", async (_req, res) => {
    try {
      await disconnect();
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      if (!isConnected()) {
        return res.status(503).json({ message: "Database not connected" });
      }
      const { username, password } = req.body;
      const result = await query(
        `SELECT u.*, r.RoleName, b.BranchName 
         FROM Users u 
         LEFT JOIN Roles r ON u.RoleID = r.RoleID 
         LEFT JOIN Branches b ON u.BranchID = b.BranchID 
         WHERE u.Username = @username AND u.IsActive = 1`,
        { username }
      );

      if (result.recordset.length === 0) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const user = result.recordset[0];
      const validPassword = await comparePassword(password, user.PasswordHash);
      if (!validPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = generateToken({
        UserID: user.UserID,
        Username: user.Username,
        RoleID: user.RoleID,
        BranchID: user.BranchID,
        FullName: user.FullName,
      });

      const { PasswordHash, ...userWithoutPassword } = user;
      res.json({ token, user: userWithoutPassword });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/auth/register-admin", async (req, res) => {
    try {
      if (!isConnected()) {
        return res.status(503).json({ message: "Database not connected" });
      }
      const { fullName, username, password } = req.body;
      const existing = await query("SELECT UserID FROM Users WHERE Username = @username", { username });
      if (existing.recordset.length > 0) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const passwordHash = await hashPassword(password);
      const result = await query(
        `INSERT INTO Users (FullName, Username, PasswordHash, RoleID, BranchID, IsActive, CreatedAt) 
         OUTPUT INSERTED.* 
         VALUES (@fullName, @username, @passwordHash, 1, NULL, 1, GETDATE())`,
        { fullName, username, passwordHash }
      );

      res.json({ success: true, user: result.recordset[0] });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // BRANCHES
  app.get("/api/branches", authMiddleware as any, async (req: any, res) => {
    try {
      const result = await query("SELECT * FROM Branches ORDER BY BranchName");
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/branches", authMiddleware as any, requireRole(1, 2) as any, async (req: any, res) => {
    try {
      const { branchName } = req.body;
      const result = await query(
        "INSERT INTO Branches (BranchName, CreatedAt) OUTPUT INSERTED.* VALUES (@branchName, GETDATE())",
        { branchName }
      );
      emitUpdate("branch-added", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/branches/:id", authMiddleware as any, requireRole(1, 2) as any, async (req: any, res) => {
    try {
      const { branchName } = req.body;
      const result = await query(
        "UPDATE Branches SET BranchName = @branchName OUTPUT INSERTED.* WHERE BranchID = @id",
        { branchName, id: parseInt(req.params.id) }
      );
      emitUpdate("branch-updated", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/branches/:id", authMiddleware as any, requireRole(1) as any, async (req: any, res) => {
    try {
      await query("DELETE FROM Branches WHERE BranchID = @id", { id: parseInt(req.params.id) });
      emitUpdate("branch-deleted", { id: parseInt(req.params.id) });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // USERS
  app.get("/api/users", authMiddleware as any, async (req: any, res) => {
    try {
      let q = `SELECT u.UserID, u.FullName, u.Username, u.RoleID, u.BranchID, u.IsActive, u.CreatedAt, 
                r.RoleName, b.BranchName 
                FROM Users u 
                LEFT JOIN Roles r ON u.RoleID = r.RoleID 
                LEFT JOIN Branches b ON u.BranchID = b.BranchID`;
      const user = req.user;
      if (user.RoleID === 3) {
        q += ` WHERE u.BranchID = @branchId`;
        const result = await query(q, { branchId: user.BranchID });
        return res.json(result.recordset);
      }
      const result = await query(q);
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/users", authMiddleware as any, requireRole(1, 2) as any, async (req: any, res) => {
    try {
      const { fullName, username, password, roleId, branchId } = req.body;
      const existing = await query("SELECT UserID FROM Users WHERE Username = @username", { username });
      if (existing.recordset.length > 0) {
        return res.status(400).json({ message: "Username already exists" });
      }
      const passwordHash = await hashPassword(password);
      const result = await query(
        `INSERT INTO Users (FullName, Username, PasswordHash, RoleID, BranchID, IsActive, CreatedAt) 
         OUTPUT INSERTED.UserID, INSERTED.FullName, INSERTED.Username, INSERTED.RoleID, INSERTED.BranchID, INSERTED.IsActive, INSERTED.CreatedAt 
         VALUES (@fullName, @username, @passwordHash, @roleId, @branchId, 1, GETDATE())`,
        { fullName, username, passwordHash, roleId, branchId }
      );
      emitUpdate("user-added", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/users/:id", authMiddleware as any, requireRole(1, 2) as any, async (req: any, res) => {
    try {
      const { fullName, roleId, branchId, isActive } = req.body;
      const result = await query(
        `UPDATE Users SET FullName = @fullName, RoleID = @roleId, BranchID = @branchId, IsActive = @isActive 
         OUTPUT INSERTED.UserID, INSERTED.FullName, INSERTED.Username, INSERTED.RoleID, INSERTED.BranchID, INSERTED.IsActive 
         WHERE UserID = @id`,
        { fullName, roleId, branchId, isActive: isActive ? 1 : 0, id: parseInt(req.params.id) }
      );
      emitUpdate("user-updated", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/users/:id/password", authMiddleware as any, requireRole(1, 2) as any, async (req: any, res) => {
    try {
      const { password } = req.body;
      const passwordHash = await hashPassword(password);
      await query("UPDATE Users SET PasswordHash = @passwordHash WHERE UserID = @id", {
        passwordHash,
        id: parseInt(req.params.id),
      });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // ROLES
  app.get("/api/roles", authMiddleware as any, async (_req: any, res) => {
    try {
      const result = await query("SELECT * FROM Roles ORDER BY RoleID");
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // SECTIONS
  app.get("/api/sections", authMiddleware as any, async (req: any, res) => {
    try {
      const branchId = req.query.branchId;
      let q = `SELECT s.*, u.FullName as ManagerName FROM Sections s LEFT JOIN Users u ON s.ManagerID = u.UserID`;
      if (branchId) {
        q += ` WHERE s.BranchID = @branchId`;
        const result = await query(q, { branchId: parseInt(branchId as string) });
        return res.json(result.recordset);
      }
      const result = await query(q);
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/sections", authMiddleware as any, requireRole(1, 2) as any, async (req: any, res) => {
    try {
      const { sectionName, branchId, managerId } = req.body;
      const result = await query(
        `INSERT INTO Sections (SectionName, BranchID, ManagerID, CreatedAt) 
         OUTPUT INSERTED.* 
         VALUES (@sectionName, @branchId, @managerId, GETDATE())`,
        { sectionName, branchId, managerId: managerId || null }
      );
      emitUpdate("section-added", result.recordset[0], branchId);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/sections/:id", authMiddleware as any, requireRole(1, 2, 4) as any, async (req: any, res) => {
    try {
      const { sectionName, managerId } = req.body;
      const result = await query(
        `UPDATE Sections SET SectionName = @sectionName, ManagerID = @managerId OUTPUT INSERTED.* WHERE SectionID = @id`,
        { sectionName, managerId: managerId || null, id: parseInt(req.params.id) }
      );
      emitUpdate("section-updated", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/sections/:id", authMiddleware as any, requireRole(1) as any, async (req: any, res) => {
    try {
      await query("DELETE FROM Sections WHERE SectionID = @id", { id: parseInt(req.params.id) });
      emitUpdate("section-deleted", { id: parseInt(req.params.id) });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // ITEMS
  app.get("/api/items", authMiddleware as any, async (req: any, res) => {
    try {
      const { branchId, sectionId } = req.query;
      let q = `SELECT i.*, s.SectionName FROM Items i LEFT JOIN Sections s ON i.SectionID = s.SectionID WHERE 1=1`;
      const params: Record<string, any> = {};
      if (branchId) { q += ` AND i.BranchID = @branchId`; params.branchId = parseInt(branchId as string); }
      if (sectionId) { q += ` AND i.SectionID = @sectionId`; params.sectionId = parseInt(sectionId as string); }
      q += ` ORDER BY i.ItemName`;
      const result = await query(q, params);
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/items", authMiddleware as any, requireRole(1, 2, 4) as any, async (req: any, res) => {
    try {
      const { itemName, sectionId, branchId } = req.body;
      const result = await query(
        `INSERT INTO Items (ItemName, SectionID, BranchID, IsActive, CreatedAt) 
         OUTPUT INSERTED.* VALUES (@itemName, @sectionId, @branchId, 1, GETDATE())`,
        { itemName, sectionId, branchId }
      );
      emitUpdate("item-added", result.recordset[0], branchId);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/items/:id", authMiddleware as any, requireRole(1, 2, 4) as any, async (req: any, res) => {
    try {
      const { itemName, isActive } = req.body;
      const result = await query(
        `UPDATE Items SET ItemName = @itemName, IsActive = @isActive OUTPUT INSERTED.* WHERE ItemID = @id`,
        { itemName, isActive: isActive ? 1 : 0, id: parseInt(req.params.id) }
      );
      emitUpdate("item-updated", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // REPORTS
  app.get("/api/reports", authMiddleware as any, async (req: any, res) => {
    try {
      const { branchId, status } = req.query;
      const user = req.user;
      let q = `SELECT r.*, u.FullName as FromUserName, s.SectionName 
               FROM Reports r 
               LEFT JOIN Users u ON r.FromUserID = u.UserID 
               LEFT JOIN Sections s ON r.ToSectionID = s.SectionID WHERE 1=1`;
      const params: Record<string, any> = {};

      if (branchId) { q += ` AND r.BranchID = @branchId`; params.branchId = parseInt(branchId as string); }
      if (status) { q += ` AND r.Status = @status`; params.status = status; }
      if (user.RoleID === 3 && user.BranchID) { q += ` AND r.BranchID = @userBranchId`; params.userBranchId = user.BranchID; }
      if (user.RoleID === 5 || user.RoleID === 6) {
        q += ` AND r.ToSectionID IN (SELECT SectionID FROM Sections WHERE ManagerID = @managerId)`;
        params.managerId = user.UserID;
      }

      q += ` ORDER BY r.CreatedAt DESC`;
      const result = await query(q, params);
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/reports", authMiddleware as any, requireRole(1, 2, 3, 4) as any, async (req: any, res) => {
    try {
      const { title, description, toSectionId, branchId, expireTime } = req.body;
      const result = await query(
        `INSERT INTO Reports (Title, Description, FromUserID, ToSectionID, BranchID, Status, CreatedAt, ExpireTime, CompletedAt) 
         OUTPUT INSERTED.* 
         VALUES (@title, @description, @fromUserId, @toSectionId, @branchId, 'Pending', GETDATE(), @expireTime, NULL)`,
        { title, description, fromUserId: req.user.UserID, toSectionId, branchId, expireTime }
      );
      emitUpdate("report-added", result.recordset[0], branchId);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/reports/:id/status", authMiddleware as any, requireRole(1, 2, 3, 4, 5) as any, async (req: any, res) => {
    try {
      const { status } = req.body;
      let completedAt = status === 'Done' ? ", CompletedAt = GETDATE()" : "";
      const result = await query(
        `UPDATE Reports SET Status = @status ${completedAt} OUTPUT INSERTED.* WHERE ReportID = @id`,
        { status, id: parseInt(req.params.id) }
      );
      emitUpdate("report-updated", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // WORKERS
  app.get("/api/workers", authMiddleware as any, async (req: any, res) => {
    try {
      const { branchId, sectionId } = req.query;
      const user = req.user;
      let q = `SELECT w.*, s.SectionName, b.BranchName FROM Workers w 
               LEFT JOIN Sections s ON w.SectionID = s.SectionID 
               LEFT JOIN Branches b ON w.BranchID = b.BranchID WHERE 1=1`;
      const params: Record<string, any> = {};

      if (branchId) { q += ` AND w.BranchID = @branchId`; params.branchId = parseInt(branchId as string); }
      if (sectionId) { q += ` AND w.SectionID = @sectionId`; params.sectionId = parseInt(sectionId as string); }
      if (user.RoleID === 3 && user.BranchID) { q += ` AND w.BranchID = @userBranchId`; params.userBranchId = user.BranchID; }
      if (user.RoleID === 4) {
        q += ` AND w.SectionID IN (SELECT SectionID FROM Sections WHERE ManagerID = @managerId)`;
        params.managerId = user.UserID;
      }

      q += ` ORDER BY w.WorkerName`;
      const result = await query(q, params);
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/workers", authMiddleware as any, requireRole(1, 2, 4) as any, async (req: any, res) => {
    try {
      const { workerName, branchId, sectionId, hireDate } = req.body;
      const result = await query(
        `INSERT INTO Workers (WorkerName, BranchID, SectionID, HireDate, IsActive) 
         OUTPUT INSERTED.* VALUES (@workerName, @branchId, @sectionId, @hireDate, 1)`,
        { workerName, branchId, sectionId, hireDate }
      );
      emitUpdate("worker-added", result.recordset[0], branchId);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/workers/:id", authMiddleware as any, requireRole(1, 2, 4) as any, async (req: any, res) => {
    try {
      const { workerName, sectionId, isActive } = req.body;
      const result = await query(
        `UPDATE Workers SET WorkerName = @workerName, SectionID = @sectionId, IsActive = @isActive 
         OUTPUT INSERTED.* WHERE WorkerID = @id`,
        { workerName, sectionId, isActive: isActive ? 1 : 0, id: parseInt(req.params.id) }
      );
      emitUpdate("worker-updated", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // ATTENDANCE
  app.get("/api/attendance", authMiddleware as any, async (req: any, res) => {
    try {
      const { branchId, date } = req.query;
      let q = `SELECT a.*, w.WorkerName FROM Attendance a 
               LEFT JOIN Workers w ON a.WorkerID = w.WorkerID WHERE 1=1`;
      const params: Record<string, any> = {};

      if (date) { q += ` AND a.Date = @date`; params.date = date; }
      if (branchId) { q += ` AND w.BranchID = @branchId`; params.branchId = parseInt(branchId as string); }

      q += ` ORDER BY w.WorkerName`;
      const result = await query(q, params);
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/attendance", authMiddleware as any, async (req: any, res) => {
    try {
      const { workerId, date, status, notes } = req.body;
      const existing = await query(
        "SELECT AttendanceID FROM Attendance WHERE WorkerID = @workerId AND Date = @date",
        { workerId, date }
      );
      let result;
      if (existing.recordset.length > 0) {
        result = await query(
          `UPDATE Attendance SET Status = @status, Notes = @notes OUTPUT INSERTED.* WHERE WorkerID = @workerId AND Date = @date`,
          { status, notes: notes || null, workerId, date }
        );
      } else {
        result = await query(
          `INSERT INTO Attendance (WorkerID, Date, Status, Notes) OUTPUT INSERTED.* VALUES (@workerId, @date, @status, @notes)`,
          { workerId, date, status, notes: notes || null }
        );
      }
      emitUpdate("attendance-updated", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // PENALTIES
  app.get("/api/penalties", authMiddleware as any, async (req: any, res) => {
    try {
      const { workerId, branchId } = req.query;
      let q = `SELECT p.*, w.WorkerName FROM Penalties p LEFT JOIN Workers w ON p.WorkerID = w.WorkerID WHERE 1=1`;
      const params: Record<string, any> = {};

      if (workerId) { q += ` AND p.WorkerID = @workerId`; params.workerId = parseInt(workerId as string); }
      if (branchId) { q += ` AND w.BranchID = @branchId`; params.branchId = parseInt(branchId as string); }

      q += ` ORDER BY p.Date DESC`;
      const result = await query(q, params);
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/penalties", authMiddleware as any, requireRole(1, 2, 3, 4) as any, async (req: any, res) => {
    try {
      const { workerId, amount, reason, date } = req.body;
      const result = await query(
        `INSERT INTO Penalties (WorkerID, Amount, Reason, Date) OUTPUT INSERTED.* VALUES (@workerId, @amount, @reason, @date)`,
        { workerId, amount, reason, date }
      );
      emitUpdate("penalty-added", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // LEAVES
  app.get("/api/leaves", authMiddleware as any, async (req: any, res) => {
    try {
      const { workerId, branchId } = req.query;
      let q = `SELECT l.*, w.WorkerName, u.FullName as ApprovedByName 
               FROM Leaves l LEFT JOIN Workers w ON l.WorkerID = w.WorkerID 
               LEFT JOIN Users u ON l.ApprovedBy = u.UserID WHERE 1=1`;
      const params: Record<string, any> = {};

      if (workerId) { q += ` AND l.WorkerID = @workerId`; params.workerId = parseInt(workerId as string); }
      if (branchId) { q += ` AND w.BranchID = @branchId`; params.branchId = parseInt(branchId as string); }

      q += ` ORDER BY l.StartDate DESC`;
      const result = await query(q, params);
      res.json(result.recordset);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/leaves", authMiddleware as any, requireRole(1, 2, 3, 4) as any, async (req: any, res) => {
    try {
      const { workerId, startDate, endDate, reason } = req.body;
      const result = await query(
        `INSERT INTO Leaves (WorkerID, StartDate, EndDate, Reason, ApprovedBy) 
         OUTPUT INSERTED.* VALUES (@workerId, @startDate, @endDate, @reason, @approvedBy)`,
        { workerId, startDate, endDate, reason, approvedBy: req.user.UserID }
      );
      emitUpdate("leave-added", result.recordset[0]);
      res.json(result.recordset[0]);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // DASHBOARD STATS
  app.get("/api/dashboard/stats", authMiddleware as any, async (req: any, res) => {
    try {
      const user = req.user;
      const branchFilter = user.BranchID ? `WHERE BranchID = ${user.BranchID}` : '';
      const branchFilterAnd = user.BranchID ? `AND BranchID = ${user.BranchID}` : '';

      const [branches, users, workers, pendingReports, sections] = await Promise.all([
        query(`SELECT COUNT(*) as count FROM Branches`),
        query(`SELECT COUNT(*) as count FROM Users WHERE IsActive = 1 ${user.BranchID ? `AND BranchID = ${user.BranchID}` : ''}`),
        query(`SELECT COUNT(*) as count FROM Workers WHERE IsActive = 1 ${user.BranchID ? `AND BranchID = ${user.BranchID}` : ''}`),
        query(`SELECT COUNT(*) as count FROM Reports WHERE Status IN ('Pending','InProgress') ${branchFilterAnd}`),
        query(`SELECT COUNT(*) as count FROM Sections ${branchFilter}`),
      ]);

      res.json({
        branches: branches.recordset[0].count,
        users: users.recordset[0].count,
        workers: workers.recordset[0].count,
        pendingReports: pendingReports.recordset[0].count,
        sections: sections.recordset[0].count,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Check and expire overdue reports periodically
  setInterval(async () => {
    if (!isConnected()) return;
    try {
      const expired = await query(
        `UPDATE Reports SET Status = 'Expired' OUTPUT INSERTED.* 
         WHERE Status IN ('Pending', 'InProgress') AND ExpireTime < GETDATE()`
      );
      if (expired.recordset.length > 0) {
        expired.recordset.forEach((report: any) => {
          emitUpdate("report-expired", report, report.BranchID);
        });
      }
    } catch (err) {
      // Silently handle - DB might not be connected
    }
  }, 60000);

  return httpServer;
}
