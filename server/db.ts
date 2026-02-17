import sql from 'mssql';

let pool: sql.ConnectionPool | null = null;
let currentConfig: sql.config | null = null;

export async function connectToDatabase(config: {
  server: string;
  database: string;
  user: string;
  password: string;
}): Promise<boolean> {
  try {
    if (pool) {
      await pool.close();
      pool = null;
    }

    const sqlConfig: sql.config = {
      user: config.user,
      password: config.password,
      database: config.database,
      server: config.server,
      options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
      },
      connectionTimeout: 15000,
      requestTimeout: 30000,
    };

    pool = await sql.connect(sqlConfig);
    currentConfig = sqlConfig;
    console.log('Connected to SQL Server successfully');
    return true;
  } catch (err) {
    console.error('SQL Server connection error:', err);
    pool = null;
    currentConfig = null;
    return false;
  }
}

export async function testConnection(config: {
  server: string;
  database: string;
  user: string;
  password: string;
}): Promise<{ success: boolean; message: string }> {
  let testPool: sql.ConnectionPool | null = null;
  try {
    const sqlConfig: sql.config = {
      user: config.user,
      password: config.password,
      database: config.database,
      server: config.server,
      options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
      },
      connectionTimeout: 10000,
      requestTimeout: 10000,
    };

    testPool = await new sql.ConnectionPool(sqlConfig).connect();
    await testPool.request().query('SELECT 1 AS test');
    await testPool.close();
    return { success: true, message: 'Connection successful' };
  } catch (err: any) {
    if (testPool) {
      try { await testPool.close(); } catch {}
    }
    return { success: false, message: err.message || 'Connection failed' };
  }
}

export function getPool(): sql.ConnectionPool | null {
  return pool;
}

export function isConnected(): boolean {
  return pool !== null && pool.connected;
}

export async function query(queryStr: string, params?: Record<string, any>): Promise<sql.IResult<any>> {
  if (!pool || !pool.connected) {
    throw new Error('Database not connected');
  }
  const request = pool.request();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      request.input(key, value);
    });
  }
  return request.query(queryStr);
}

export async function disconnect(): Promise<void> {
  if (pool) {
    await pool.close();
    pool = null;
    currentConfig = null;
  }
}
