"use client";

import { useState } from "react";

type Ingredient = { amount?: number | null; quantity?: string; unit?: string; name: string };
type RecipeData = {
  prep_time?: string; cook_time?: string; total_time?: string;
  servings?: number; yield?: string; ingredients?: Ingredient[];
  directions?: string[]; notes?: string; nutrition?: string;
};

function amountText(value: number) {
  if (!Number.isFinite(value)) return "";
  const whole = Math.floor(value);
  const fraction = value - whole;
  const choices: [number, string][] = [[0.125,"⅛"],[0.25,"¼"],[0.333,"⅓"],[0.375,"⅜"],[0.5,"½"],[0.625,"⅝"],[0.667,"⅔"],[0.75,"¾"],[0.875,"⅞"]];
  const match = choices.find(([n]) => Math.abs(n - fraction) < 0.035);
  if (!match) return Number(value.toFixed(2)).toString();
  return (whole ? whole + " " : "") + match[1];
}

export default function RecipeCard({ recipe, title }: { recipe: RecipeData; title: string }) {
  const base = Math.max(1, Number(recipe.servings) || 1);
  const [servings, setServings] = useState(base);
  const [checkedIngredients, setCheckedIngredients] = useState<number[]>([]);
  const multiplier = servings / base;
  const ingredients = recipe.ingredients || [];
  return <section className="recipe-card" aria-labelledby="recipe-card-title" style={{margin:"42px 0",padding:24,border:"1px solid #dce1e7",borderTop:"5px solid #c92332",borderRadius:8,background:"#fff"}}>
    <p style={{fontSize:10,fontWeight:900,letterSpacing:".16em",color:"#c92332",margin:0}}>🍴 ON POINT FOOD · LET’S MAKE IT</p>
    <h2 id="recipe-card-title" style={{font:"bold clamp(27px,4vw,36px) Georgia,serif",margin:"8px 0"}}>{title}</h2>
    <div style={{display:"flex",gap:18,flexWrap:"wrap",color:"#657184",fontSize:13,marginBottom:20}}>
      {recipe.prep_time && <span><b>Prep:</b> {recipe.prep_time}</span>}
      {recipe.cook_time && <span><b>Cook:</b> {recipe.cook_time}</span>}
      {recipe.total_time && <span><b>Total:</b> {recipe.total_time}</span>}
      {recipe.yield && <span><b>Yield:</b> {recipe.yield}</span>}
    </div>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap",padding:"14px 0",borderTop:"1px solid #dce1e7",borderBottom:"1px solid #dce1e7"}}>
      <strong>🛒 Ingredients</strong>
      <div style={{display:"flex",alignItems:"center",gap:7,fontSize:13}}>
        <span>Scale it:</span>
        {[0.5,1,2].map(factor=><button key={factor} type="button" onClick={()=>setServings(Math.max(0.5,base*factor))} aria-pressed={servings===Math.max(0.5,base*factor)} style={{padding:"7px 10px",border:"1px solid #cbd2dc",borderRadius:4,background:servings===Math.max(0.5,base*factor)?"#101f33":"#fff",color:servings===Math.max(0.5,base*factor)?"#fff":"#172334",fontWeight:800}}>{factor===0.5?"½×":factor===1?"1×":"2×"}</button>)}
      </div>
    </div>
    <p style={{fontSize:12,color:"#657184",margin:"8px 0 14px"}}>Showing quantities for {servings} {servings===1?"serving":"servings"}.</p>
    <ul style={{listStyle:"none",padding:0,margin:0,display:"grid",gap:10}}>
      {ingredients.map((item,index)=>{
        const qty = typeof item.amount === "number" ? amountText(item.amount*multiplier) : item.quantity || "";
        const checked = checkedIngredients.includes(index);
        return <li key={index} style={{display:"flex",gap:10,alignItems:"baseline",borderBottom:"1px solid #eef0f3",paddingBottom:9,opacity:checked ? 0.55 : 1}}>
          <label style={{display:"flex",gap:10,alignItems:"baseline",cursor:"pointer",textDecoration:checked ? "line-through" : "none"}}>
            <input type="checkbox" checked={checked} onChange={(event)=>setCheckedIngredients(current=>event.target.checked?[...current,index]:current.filter(itemIndex=>itemIndex!==index))} style={{accentColor:"#c92332"}}/>
            <span>{[qty,item.unit,item.name].filter(Boolean).join(" ")}</span>
          </label>
        </li>;
      })}
    </ul>
    {!!recipe.directions?.length && <div style={{marginTop:28}}>
      <h3 style={{font:"bold 23px Georgia,serif",margin:"0 0 14px"}}>👩‍🍳 Directions</h3>
      <ol style={{paddingLeft:22,display:"grid",gap:15,lineHeight:1.7}}>
        {recipe.directions.map((step,index)=><li key={index} style={{paddingLeft:5}}>{step}</li>)}
      </ol>
    </div>}
    {recipe.notes && <div style={{marginTop:24,padding:16,background:"#f3f5f7",borderLeft:"3px solid #101f33"}}><h3 style={{margin:"0 0 7px",font:"bold 17px Georgia,serif"}}>💡 Cook’s Notes</h3><p style={{margin:0,lineHeight:1.7,color:"#465365"}}>{recipe.notes}</p></div>}
    {ingredients.length>0&&<p style={{fontSize:11,color:"#657184",margin:"18px 0 0"}}>☑️ {checkedIngredients.length} of {ingredients.length} ingredients checked off.</p>}\n    {recipe.nutrition && <div style={{marginTop:20,paddingTop:16,borderTop:"1px solid #dce1e7"}}><h3 style={{font:"bold 17px Georgia,serif",margin:"0 0 6px"}}>Nutrition Information</h3><p style={{fontSize:13,color:"#657184",margin:0}}>{recipe.nutrition}</p></div>}
  </section>;
}
