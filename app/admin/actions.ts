"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertAdminWritesAllowed, requireAdmin } from "@/lib/supabase/server";
import { submitIndexNowUrls } from "@/lib/indexnow";

const siteUrl = "https://on-point-news-7lei.vercel.app";

const val=(f:FormData,k:string)=>String(f.get(k)||"").trim();
const fail=(id:string,msg:string):never=>redirect("/admin/"+id+"?error="+encodeURIComponent(msg));

function recipeDataFromForm(form:FormData) {
  if (!form.has("recipe_enabled")) return null;
  const lines=(key:string)=>val(form,key).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const ingredients=lines("recipe_ingredients").map(line=>{
    const [rawAmount,unit,...rest]=line.split("|").map(x=>x.trim());
    const name=rest.join(" | ");
    const amount=rawAmount ? Number(rawAmount) : NaN;
    return { ...(rawAmount && Number.isFinite(amount)?{amount}:{...(rawAmount?{quantity:rawAmount}:{})}), ...(unit?{unit}:{}), name:name||unit||rawAmount };
  }).filter(x=>x.name);
  const directions=lines("recipe_directions");
  return {
    prep_time:val(form,"recipe_prep_time")||undefined,
    cook_time:val(form,"recipe_cook_time")||undefined,
    total_time:val(form,"recipe_total_time")||undefined,
    servings:Number(val(form,"recipe_servings"))||undefined,
    yield:val(form,"recipe_yield")||undefined,
    ingredients,directions,
    notes:val(form,"recipe_notes")||undefined,
    nutrition:val(form,"recipe_nutrition")||undefined
  };
}

export async function createDraft(form:FormData) {
  const {db,user}=await requireAdmin();
  assertAdminWritesAllowed();
  const headline=val(form,"headline"), body=val(form,"body"), category_id=Number(val(form,"category_id")), image_id=val(form,"image_id")||null, is_breaking=form.has("is_breaking"), is_featured=form.has("is_featured"), recipe_data=recipeDataFromForm(form);
  if(!headline||!body||!category_id) redirect("/admin/new?error=Complete+all+required+fields");
  const slug=headline.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)+"-"+crypto.randomUUID().slice(0,6);
  const {data:author}=await db.from("authors").select("id").eq("profile_id",user.id).maybeSingle();
  if(!author) redirect("/admin/new?error=Newsroom+author+profile+is+missing");
  const {data,error}=await db.from("articles").insert({headline,body,category_id,image_id,author_id:author.id,slug,status:"draft",is_breaking,is_featured,...(form.has("recipe_enabled")?{recipe_data}:{})}).select("id").single();
  if(error) redirect("/admin/new?error="+encodeURIComponent(error.message));
  if(image_id){const {error:mediaError}=await db.from("media").update({alt:val(form,"image_alt"),description:val(form,"image_description")||null,caption:val(form,"image_caption")||null,credit:val(form,"image_credit"),license:val(form,"image_license")||"Not specified"}).eq("id",image_id);if(mediaError) redirect("/admin/new?error="+encodeURIComponent(mediaError.message));}
  revalidatePath("/");
  redirect("/admin/"+data.id);
}

export async function attachArticleImage(articleId:string,imageId:string) {
  const {db}=await requireAdmin();
  assertAdminWritesAllowed();
  if(!articleId || !imageId) throw new Error("Missing article or image ID.");
  const {data:article,error}=await db.from("articles").update({image_id:imageId}).eq("id",articleId).select("slug,status").maybeSingle();
  if(error) throw new Error(error.message);
  if(!article) throw new Error("Article not found or you do not have permission to update it.");
  revalidatePath("/");
  if(article.slug) revalidatePath("/article/"+article.slug);
  if(article.status === "published" && article.slug) await submitIndexNowUrls([`${siteUrl}/article/${article.slug}`]);
}

export async function attachExistingArticleImage(articleId:string,imageId:string) {
  const {db}=await requireAdmin();
  assertAdminWritesAllowed();
  if(!articleId || !imageId) throw new Error("Missing article or image ID.");
  const {data:media,error:mediaError}=await db.from("media").select("id,path,alt,description,caption,credit").eq("id",imageId).maybeSingle();
  if(mediaError) throw new Error(mediaError.message);
  if(!media) throw new Error("Image not found.");
  const {data:article,error}=await db.from("articles").update({image_id:imageId}).eq("id",articleId).select("slug,status").maybeSingle();
  if(error) throw new Error(error.message);
  if(!article) throw new Error("Article not found or you do not have permission to update it.");
  revalidatePath("/");
  if(article.slug) revalidatePath("/article/"+article.slug);
  if(article.status === "published" && article.slug) await submitIndexNowUrls([`${siteUrl}/article/${article.slug}`]);
  return media;
}

export async function saveDraft(form:FormData) {
  const {db}=await requireAdmin();
  assertAdminWritesAllowed();
  const id=val(form,"id");
  const headline=val(form,"headline"), body=val(form,"body"), category_id=Number(val(form,"category_id")), image_id=val(form,"image_id")||null, recipe_data=recipeDataFromForm(form);
  if(!headline||!body||!category_id) fail(id,"Headline, category and story are required.");
  const {data:existing,error:lookupError}=await db.from("articles").select("status,slug").eq("id",id).maybeSingle();
  if(lookupError) fail(id,lookupError.message);
  const existingStatus=existing?.status ?? null;
  const existingSlug=existing?.slug ?? null;
  if(!existingStatus) fail(id,"This article could not be found.");
  const nextStatus=existingStatus==="published"?"published":existingStatus==="approved"?"approved":"draft";
  const {error}=await db.from("articles").update({headline,body,category_id,image_id,subtitle:val(form,"subtitle")||null,status:nextStatus,is_breaking:form.has("is_breaking"),is_featured:form.has("is_featured"),...(form.has("recipe_enabled")?{recipe_data}:{})}).eq("id",id);
  if(error) fail(id,error.message);
  if(image_id){const {error:mediaError}=await db.from("media").update({alt:val(form,"image_alt"),description:val(form,"image_description")||null,caption:val(form,"image_caption")||null,credit:val(form,"image_credit"),license:val(form,"image_license")||"Not specified"}).eq("id",image_id);if(mediaError) fail(id,mediaError.message);}
  revalidatePath("/");
  if(existingSlug) revalidatePath("/article/"+existingSlug);
  if(existingStatus==="published" && existingSlug) await submitIndexNowUrls([`${siteUrl}/article/${existingSlug}`]);
  redirect("/admin/"+id+"?saved=1");
}

export async function approveArticle(form:FormData) {
  const {db,user}=await requireAdmin();
  assertAdminWritesAllowed();
  const id=val(form,"id"), sources=val(form,"sources").split("\n").map(x=>x.trim()).filter(Boolean);
  if(!form.has("check_sources")||!form.has("check_facts")||!form.has("check_rights")||!sources.length) fail(id,"Complete all checks and add at least one source before approval.");
  const {data:article,error:lookupError}=await db.from("articles").select("status").eq("id",id).maybeSingle();
  if(lookupError) fail(id,lookupError.message);
  if(!article || article.status==="published") fail(id,"Only an unpublished article can be approved.");
  const {error:sourceDelete}=await db.from("sources").delete().eq("article_id",id);
  if(sourceDelete) fail(id,sourceDelete.message);
  const rows=sources.map(value=>{try{const u=new URL(value);return {article_id:id,name:u.hostname.replace(/^www\./,""),url:value};}catch{return {article_id:id,name:value};}});
  const {error:sourceAdd}=await db.from("sources").insert(rows);
  if(sourceAdd) fail(id,sourceAdd.message);
  const {error}=await db.from("articles").update({status:"approved",approved_by:user.id,approved_at:new Date().toISOString()}).eq("id",id);
  if(error) fail(id,error.message);
  revalidatePath("/admin");
  redirect("/admin/"+id+"?approved=1");
}

export async function publishArticle(form:FormData) {
  const {db}=await requireAdmin();
  assertAdminWritesAllowed();
  const id=val(form,"id");
  const {data:article,error:lookupError}=await db.from("articles").select("status,slug,approved_by").eq("id",id).maybeSingle();
  if(lookupError) fail(id,lookupError.message);
  if(!article || article.status!=="approved" || !article.approved_by) fail(id,"Approve this article first. Approval and publication are separate steps.");
  const {data:published,error}=await db.from("articles").update({status:"published",publish_at:new Date().toISOString()}).eq("id",id).eq("status","approved").select("slug").maybeSingle();
  if(error) fail(id,error.message);
  if(!published) return fail(id,"The article was not published. Confirm it is still approved and try again.");
  revalidatePath("/");
  revalidatePath("/admin");
  if(published.slug) {
    revalidatePath("/article/"+published.slug);
    await submitIndexNowUrls([`${siteUrl}/article/${published.slug}`]);
  }
  redirect("/admin?published=1");
}

export async function deletePublishedArticle(form:FormData) {
  const {db}=await requireAdmin();
  assertAdminWritesAllowed();
  const id=val(form,"id");
  if(!id) redirect("/admin?error=Missing+article+ID");
  const {data:article,error:lookupError}=await db.from("articles").select("id,slug,status").eq("id",id).maybeSingle();
  if(lookupError) redirect("/admin?error="+encodeURIComponent(lookupError.message));
  if(!article) redirect("/admin?error=Article+not+found");
  if(article.status!=="published") fail(id,"This action only deletes published articles.");
  const {data:deleted,error}=await db.from("articles").delete().eq("id",id).eq("status","published").select("id").maybeSingle();
  if(error) fail(id,error.message);
  if(!deleted) fail(id,"Article was not deleted. Check your admin permissions and try again.");
  revalidatePath("/");
  revalidatePath("/admin");
  if(article.slug) {
    revalidatePath("/article/"+article.slug);
    await submitIndexNowUrls([`${siteUrl}/article/${article.slug}`]);
  }
  redirect("/admin?deleted=1");
}

export async function addArticleMedia(form:FormData) {
  const {db}=await requireAdmin();
  assertAdminWritesAllowed();
  const articleId=val(form,"article_id");
  const assetType=val(form,"asset_type");
  const placement=val(form,"placement");
  const mediaId=val(form,"media_id")||null;
  const rawUrl=val(form,"external_url");
  const caption=val(form,"caption")||null;
  const paragraphIndex=Math.max(1,Math.min(100,Number(val(form,"paragraph_index"))||1));
  if(!articleId) throw new Error("Missing article ID.");
  const {data:article,error:articleError}=await db.from("articles").select("slug,status").eq("id",articleId).maybeSingle();
  if(articleError || !article) throw new Error(articleError?.message || "Article not found.");
  if(article.status==="published") throw new Error("Supporting media can only be changed on unpublished articles.");
  if(assetType==="image") {
    if(!mediaId || !["inline","gallery"].includes(placement)) throw new Error("Choose an image and a valid placement.");
    const {data:media,error}=await db.from("media").select("id").eq("id",mediaId).maybeSingle();
    if(error || !media) throw new Error("Selected image was not found.");
  } else if(assetType==="video") {
    let url:URL;
    try { url=new URL(rawUrl); } catch { throw new Error("Enter a valid YouTube or Vimeo URL."); }
    const host=url.hostname.toLowerCase().replace(/^www\./,"");
    if(!["youtube.com","youtu.be","m.youtube.com","vimeo.com"].includes(host) || url.protocol!=="https:") throw new Error("Only HTTPS YouTube and Vimeo links are supported. Video files are not uploaded to the image-only storage bucket.");
  } else throw new Error("Unsupported media type.");
  const {data:last,error:lastError}=await db.from("article_media").select("sort_order").eq("article_id",articleId).eq("placement",placement).order("sort_order",{ascending:false}).limit(1).maybeSingle();
  if(lastError) throw new Error(lastError.message);
  const {error}=await db.from("article_media").insert({
    article_id:articleId,
    asset_type:assetType,
    placement,
    media_id:assetType==="image"?mediaId:null,
    external_url:assetType==="video"?rawUrl:null,
    caption,
    paragraph_index:assetType==="image" && placement==="inline"?paragraphIndex:1,
    sort_order:(last?.sort_order??-1)+1
  });
  if(error) throw new Error(error.message);
  revalidatePath("/article/"+article.slug);
  redirect("/admin/"+articleId+"?media=added");
}

export async function moveArticleMedia(form:FormData) {
  const {db}=await requireAdmin();
  assertAdminWritesAllowed();
  const id=val(form,"asset_id"), direction=val(form,"direction");
  if(!id || !["up","down"].includes(direction)) throw new Error("Invalid media reorder request.");
  const {data:asset,error}=await db.from("article_media").select("id,article_id,placement,sort_order,articles(status,slug)").eq("id",id).maybeSingle();
  if(error || !asset) throw new Error(error?.message || "Media item not found.");
  const article=Array.isArray(asset.articles)?asset.articles[0]:asset.articles;
  if(article?.status==="published") throw new Error("Published article media cannot be changed from this editor.");
  const {data:items,error:listError}=await db.from("article_media").select("id,sort_order").eq("article_id",asset.article_id).eq("placement",asset.placement).order("sort_order");
  if(listError) throw new Error(listError.message);
  const index=(items||[]).findIndex(item=>item.id===id), target=index+(direction==="up"?-1:1);
  if(index<0 || target<0 || target>=(items||[]).length) return;
  const current=items![index], other=items![target];
  const results=await Promise.all([
    db.from("article_media").update({sort_order:other.sort_order}).eq("id",current.id),
    db.from("article_media").update({sort_order:current.sort_order}).eq("id",other.id)
  ]);
  const failed=results.find(result=>result.error);
  if(failed?.error) throw new Error(failed.error.message);
  revalidatePath("/article/"+article?.slug);
  redirect("/admin/"+asset.article_id+"?media=reordered");
}

export async function removeArticleMedia(form:FormData) {
  const {db}=await requireAdmin();
  assertAdminWritesAllowed();
  const id=val(form,"asset_id");
  const {data:asset,error}=await db.from("article_media").select("article_id,articles(status,slug)").eq("id",id).maybeSingle();
  if(error || !asset) throw new Error(error?.message || "Media item not found.");
  const article=Array.isArray(asset.articles)?asset.articles[0]:asset.articles;
  if(article?.status==="published") throw new Error("Published article media cannot be changed from this editor.");
  const {error:deleteError}=await db.from("article_media").delete().eq("id",id);
  if(deleteError) throw new Error(deleteError.message);
  revalidatePath("/article/"+article?.slug);
  redirect("/admin/"+asset.article_id+"?media=removed");
}

export async function createCategory(form:FormData) {
  const {db}=await requireAdmin();
  assertAdminWritesAllowed();
  const name=val(form,"name").replace(/\s+/g," ");
  const rawParent=val(form,"parent_id");
  const parent_id=rawParent?Number(rawParent):null;
  if(!name || name.length>40) redirect("/admin/categories?error=Enter+a+category+name+of+40+characters+or+less");
  if(rawParent && (parent_id===null || !Number.isInteger(parent_id) || parent_id<=0)) redirect("/admin/categories?error=Invalid+parent+category");
  if(parent_id!==null){
    const {data:parent,error:parentError}=await db.from("categories").select("id,parent_id").eq("id",parent_id).maybeSingle();
    if(parentError || !parent || parent.parent_id!==null) redirect("/admin/categories?error=Choose+a+top-level+parent+category");
  }
  const slug=name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);
  if(!slug) redirect("/admin/categories?error=That+name+cannot+be+used+as+a+URL");
  let positionQuery=db.from("categories").select("position");
  positionQuery=parent_id===null?positionQuery.is("parent_id",null):positionQuery.eq("parent_id",parent_id);
  const {data:last,error:positionError}=await positionQuery.order("position",{ascending:false}).limit(1).maybeSingle();
  if(positionError) redirect("/admin/categories?error="+encodeURIComponent(positionError.message));
  const {error}=await db.from("categories").insert({name,slug,position:(last?.position??0)+1,parent_id});
  if(error) redirect("/admin/categories?error="+encodeURIComponent(error.message));
  revalidatePath("/");
  revalidatePath("/category/"+slug);
  if(parent_id!==null){
    const {data:parent}=await db.from("categories").select("slug").eq("id",parent_id).maybeSingle();
    if(parent?.slug) revalidatePath("/category/"+parent.slug);
  }
  redirect("/admin/categories?created=1");
}
