export default function Home() {
  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif'
    }}>
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '1rem' }}>
          🚀 Next.js App
        </h1>
        <p style={{ fontSize: '1.25rem', color: '#666' }}>
          Built with MCP AI Builder
        </p>
        <div style={{ marginTop: '2rem' }}>
          <a 
            href="/api/hello" 
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: '#0070f3', 
              color: 'white',
              borderRadius: '0.5rem',
              textDecoration: 'none',
              display: 'inline-block'
            }}
          >
            Test API Route
          </a>
        </div>
      </div>
    </div>
  );
}
