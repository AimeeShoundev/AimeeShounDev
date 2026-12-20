export const intro="Hi, Im Aimee. This is my portfolio. Have a look around and check out the different projects I worked on! "
const lines={
 about:[
 "I'm a Creative Technologist, game developer, and 3D artist.",
 "I graduated from Utah Valley University with a degree in Animation and Game Development.",
 "I spent three years creating interactive educational experiences for students.",
 "I love bringing ideas to life through games, animation, and immersive technology.",
 "I work with Unity, Unreal Engine, Three.js, Blender, and Maya.",
 "I'm especially passionate about virtual reality and augmented reality.",
 "I'm always experimenting with new technology and finding creative ways to use it.",
 "Hi! I'm Aimee! Welcome to my little corner of the universe!",
 "That's right, I'm the one who created this place!",
 "I thought it'd be fun to let you walk through my portfolio!"
 ],
 forest:[
 "Welcome to the jungle! Follow the trail to discover some of my educational games.",
 "Grammar Glider won Silver at the International Serious Play Awards! Look for its sign here.",
 "Check out Fun Factory! Who knew learning could be so sweet?",
 "Keep an eye out for hidden treasure and little jungle creatures!",
 "The signs scattered around the trail show you some of my work.",
 "Look for the little frogs! I saw a macaw by the trail, too."
 ],
 ocean:[
 "Have you visited the ocean yet? There's an entire underwater world waiting for you!",
 "Some of my augmented reality projects are hidden beneath the waves.",
 "Look for plaques on the rocks in the ocean. Each one has something different to discover.",
 "Don't forget to explore the underwater caves. There might be treasure inside!",
 "Want to design a backyard? Look for Poolscape AR and Garden AR in the ocean."
 ],
 planet:[
 "Feeling adventurous? Take the portal to Alien Planet!",
 "The aliens are friendly… unless you shoot them with the red gun!",
 "Try trapping an alien in a bubble. I promise they'll be okay!",
 "You can shoot the crystals and collect their shards!",
 "Even the UFOs react when you shoot them. Give it a try!",
 "On Alien Planet, look for Tiny Troops AR and my Unreal Engine VR project."
 ],
 tips:[
 "Click on any project sign to learn more about what I created.",
 "Some projects have videos, and others you can actually play!",
 "The green dots on your map show which projects you've already visited.",
 "There are 19 projects across all three worlds. Think you can find them all?",
 "If you have a VR headset, you can step right inside my portfolio!"
 ],
 personal:[
 "I've always loved creating worlds that people can get lost in.",
 "My favorite part of development is seeing someone enjoy something I've created.",
 "I believe learning should feel like playing.",
 "Every project here has taught me something new.",
 "Thanks for taking the time to explore my work. It really means a lot to me!",
 "I'm always looking for my next creative adventure. Maybe we could build something together!"
 ],
 fun:[
 "Don't mind me, I'm just making sure everything is still working!",
 "I promise there aren't any bugs here… except the ones with wings.",
 "I should probably be coding right now.",
 "I've spent a lot of time in this jungle. Literally.",
 "Wait… have we met before?"
 ]
}
export function conversation(){
 let index=0,complete=false
 const cursors={},order=['about','forest','tips','ocean','personal','planet','fun','project']
 return (progress,signs=[],position)=>{
  if(!index++)return intro
  const seen=progress?.seen||(()=>false),worlds=progress?.worlds||{}
  const all=Object.values(worlds).flat()
  if(!complete&&all.length&&all.every(seen)){
   complete=true
   return "You found all 19 projects! Thanks for exploring all three worlds with me!"
  }
  let key=order[(index-2)%order.length]
  if(key==='project'){
   const next=signs.filter(s=>!seen(s.title)).sort((a,b)=>a.p.distanceToSquared(position)-b.p.distanceToSquared(position))[0]
   if(next)return "Here's a project nearby you haven't seen yet. Look for the "+next.title+" sign!"
   key='ocean'
  }
  if(key==='ocean'||key==='planet'){
   const other=key==='planet'?'ocean':'planet'
   if(worlds[key]?.some(seen)&&worlds[other]?.every(t=>!seen(t)))key=other
  }
  const i=cursors[key]||0
  cursors[key]=i+1
  return lines[key][i%lines[key].length]
 }
}
