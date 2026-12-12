// All public day numbers start at one. Completion dates use whole local calendar days.
const LEN:usize=180;
#[derive(Default)]
struct Course { dates:Vec<u32> }
impl Course {
 fn new()->Self{Self{dates:vec![0;LEN]}}
 fn next(&self)->u32{self.dates.iter().position(|d|*d==0).map_or(0,|k|k as u32+1)}
 fn count(&self,start:usize,n:usize)->u32{
    self.dates.iter().skip(start).take(n).filter(|d|**d!=0).count() as u32
 }
 fn streak(&self,today:u32)->u32{
    let end=if self.dates.contains(&today){today}else{today.saturating_sub(1)};
    (1..=end).rev().take_while(|d|self.dates.contains(d)).count() as u32
 }
}
thread_local!{static COURSE:std::cell::RefCell<Course>=std::cell::RefCell::new(Course::new());}
#[no_mangle] pub extern "C" fn mark(day:usize,date:u32){
 if (1..=LEN).contains(&day){COURSE.with(|s|s.borrow_mut().dates[day-1]=date)}
}
#[no_mangle] pub extern "C" fn next()->u32{ COURSE.with(|s|s.borrow().next()) }
#[no_mangle] pub extern "C" fn count(start:usize,n:usize)->u32{ COURSE.with(|s|s.borrow().count(start,n)) }
#[no_mangle] pub extern "C" fn streak(today:u32)->u32{COURSE.with(|s|s.borrow().streak(today))}
#[no_mangle] pub extern "C" fn active(date:u32)->bool{date!=0 && COURSE.with(|s|s.borrow().dates.contains(&date))}
#[no_mangle] pub extern "C" fn topic(day:u32)->u32{day.saturating_sub(1)/6}
#[no_mangle] pub extern "C" fn mode(day:u32)->u32{day.saturating_sub(1)%6}
// First four lessons use a new exchange. On day five play all roles,
// and on day six vary the order and test recall.
#[no_mangle] pub extern "C" fn pair(day:u32,i:u32)->u32{
 let k=mode(day);topic(day)*4+match k{4=>i%4,5=>[2,0,3,1][i as usize%4],_=>k}
}
#[no_mangle] pub extern "C" fn phase(seconds:u32)->u32{
 match seconds {0..=299=>0,300..=899=>1,900..=1499=>2,1500..=1799=>3,_=>4}
}
#[test] fn history(){
 let mut c=Course::new();assert_eq!(c.next(),1); assert_eq!(c.streak(19700),0);
 c.dates[0..4].copy_from_slice(&[21,21,22,24]);
 assert_eq!(c.streak(23),2);assert_eq!(c.streak(24),1);assert_eq!(c.streak(26),0);
 c.dates[5]=23;assert_eq!(c.streak(24),4);assert_eq!(c.next(),5);
 c.dates.fill(77);assert_eq!(c.next(),0);assert_eq!(c.count(150,30),30);
}
#[test] fn plan(){assert_eq!(pair(180,2),119);assert_eq!(pair(7,0),4);assert_eq!(phase(1800),4);
 for d in 1..=180 { for i in 0..4 {assert!(pair(d,i)<120);} }}

// Store a review as a date and level in a single integer so they change together.
#[no_mangle]
pub extern "C" fn review(today:u32, prior:u32, remembered:bool)->u32 {
    let level = if remembered {(prior % 10 + 1).min(5)} else {0};
    let wait = [0,1,3,7,14,30][level as usize];
    (today + wait)*10 + level
}
#[no_mangle]
pub extern "C" fn due(today:u32, prior:u32)->bool{ prior / 10 <= today }

#[no_mangle]
pub extern "C" fn longest()->u32 {
    COURSE.with(|s|{
        let mut days=s.borrow().dates.clone();
        days.sort_unstable();
        days.dedup();
        let (mut prev,mut length,mut best)=(0,0,0);
        for n in days.into_iter().filter(|n| *n>0) {
            length=if n==prev+1 {length+1} else {1};
            best=best.max(length);
            prev=n;
        }
        best
    })
}
#[test]
fn recall(){
    let first=review(20100,0,true);
    assert_eq!(first,201011);
    assert!(!due(20100,first));
    assert!(due(20101,first));
    assert_eq!(review(20101,first,true),201042);
    assert_eq!(review(20101,first,false),201010);
    for (idx,val) in [15,11,12,13,12,0,20].iter().enumerate(){ mark(idx+1,*val) }
    assert_eq!(longest(),3);
}
