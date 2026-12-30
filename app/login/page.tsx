import Link from "next/link";
import { signIn } from "./actions";

export default async function Login({ searchParams }: { searchParams: Promise<{error?:string}> }) {
  const { error } = await searchParams;
  return <main className="login-shell" style={{maxWidth:440,margin:"80px auto",padding:24,fontFamily:"Arial,sans-serif"}}>
    <Link href="/" style={{color:"#c92332",fontWeight:800,textDecoration:"none"}}>← ON POINT NEWS</Link>
    <h1 style={{font:"bold 38px Georgia,serif",color:"#101f33",marginTop:28}}>Newsroom sign in</h1>
    <p style={{color:"#657184",lineHeight:1.6}}>Sign in with your newsroom owner account to review and manage articles.</p>
    {error && <p role="alert" style={{background:"#fff0f0",padding:12,color:"#a11"}}>{error}</p>}
    <form action={signIn} style={{display:"grid",gap:12}}>
      <label>Email<input required name="email" type="email" autoComplete="email" style={field}/></label>
      <label>Password<input required name="password" type="password" autoComplete="current-password" style={field}/></label>
      <label style={{display:"flex",alignItems:"center",gap:9,color:"#344256",fontSize:14}}><input type="checkbox" name="rememberMe" style={{width:16,height:16}}/> Remember me on this device (30 days)</label>
      <button style={button}>Sign in</button>
    </form>
  </main>;
}
const field={display:"block",width:"100%",padding:12,border:"1px solid #ccd3dc",marginTop:6,borderRadius:4} as const;
const button={padding:13,background:"#101f33",color:"white",border:0,borderRadius:4,fontWeight:800,cursor:"pointer"} as const;
