import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// 🍱 รายการอีโมจิสำเร็จรูปยอดนิยมสำหรับระบบคลัง
const EMOJI_OPTIONS = ['🍱', '🚗', '💼', '🛍️', '🏠', '🍿', '☕', '💊', '🎓', '💵', '💳', '⚡', '📝', '🧸', '🛒', '💰'];

function App() {
  // สิทธิ์ผู้ใช้เริ่มต้น: 'guest', 'student', 'admin' 
  const [userRole, setUserRole] = useState('guest'); 
  const [activeTab, setActiveTab] = useState('login-screen'); 
  const [currentUser, setCurrentUser] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // --- 📝 STATE: ฟอร์มและการจัดการข้อมูลของผู้ใช้ ---
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  
  // ✨ จุดสำคัญ: กำหนดให้ส่ง role: 'student' ไปเป็นค่าเริ่มต้นเสมอ (ฝั่งหลังบ้านจะได้ไม่ฟ้อง Error)
  const [registerForm, setRegisterForm] = useState({ fullName: '', username: '', email: '', password: '', role: 'student' });
  const [forgotEmail, setForgotEmail] = useState('');

  // --- 💰 STATE: รายการรายรับ-รายจ่าย (Student CRUD) ---
  const [txForm, setTxForm] = useState({ id: null, type: 'expense', categoryId: '', amount: '', memo: '', date: new Date().toISOString().substring(0,10) });
  const [customCategory, setCustomCategory] = useState(''); 
  const [monthlyBudget, setMonthlyBudget] = useState(0); 
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(0);

  // --- 📊 STATE: ระบบตัวกรองช่วงเวลา (Filter) ---
  const [dateFilter, setDateFilter] = useState('all'); 
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // --- 👤 STATE: จัดการโปรไฟล์ส่วนตัวนักศึกษา ---
  const [profileForm, setProfileForm] = useState({ fullName: '', password: '', avatar: '🎓' });

  // --- 📁 STATE: การจัดการฝั่งแอดมิน (Admin CRUD) ---
  const [catForm, setCatForm] = useState({ id: null, name: '', type: 'expense', color: '#3b82f6', icon: '🍱', isActive: true });
  const [searchCategoryQuery, setSearchCategoryQuery] = useState(''); 
  const [searchUserQuery, setSearchUserQuery] = useState(''); 

  // --- 💾 STORE: คลังเก็บข้อมูลที่ดึงมาจากฐานข้อมูลจริง ---
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminStats, setAdminStats] = useState({ userCount: 0, txCount: 0 });

  // 🌐 ฟังก์ชันดึงข้อมูลจากฐานข้อมูล Backend หลัก
  const loadBackendData = async () => {
    try {
      const resCat = await axios.get(`${API_URL}/categories`);
      if (resCat.data) setCategories(resCat.data);
    } catch (e) {
      console.error("❌ ไม่สามารถดึงข้อมูลหมวดหมู่ได้:", e);
    }

    try {
      const resTx = await axios.get(`${API_URL}/transactions`); 
      if (resTx.data) setTransactions(resTx.data);
    } catch (e) {
      console.error("❌ ไม่สามารถดึงข้อมูลธุรกรรมได้:", e);
    }

    try {
      const resUsers = await axios.get(`${API_URL}/users`); 
      if (resUsers.data) {
        setAdminUsers(resUsers.data);
      }
    } catch (e) {
      console.error("❌ ไม่สามารถดึงข้อมูลรายชื่อผู้ใช้งานได้:", e);
    }
  };

  useEffect(() => {
    loadBackendData();
  }, []);

  // อัปเดตตัวเลขแผงควบคุมสถิติของ Admin
  useEffect(() => {
    setAdminStats({
      userCount: adminUsers.length,
      txCount: transactions.length
    });
  }, [adminUsers, transactions]);


  // --- 🛠️ FUNCTIONS: ระบบ AUTH & PROFILE ---
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/auth/login`, loginForm);
      const userData = res.data?.user || res.data;
      if (!userData) return alert('❌ ข้อมูลเข้าสู่ระบบไม่ถูกต้อง');

      setCurrentUser(userData);
      setMonthlyBudget(userData.monthlyBudget || 0);
      setProfileForm({ fullName: userData.fullName, password: '', avatar: userData.avatar || '🎓' });
      
      if (userData.role === 'admin') {
        setUserRole('admin');
        setActiveTab('admin-categories');
      } else {
        setUserRole('student');
        setActiveTab('student-wallet');
      }
      alert(`👋 ยินดีต้อนรับกลับมาครับพี่: ${userData.fullName}`);
      loadBackendData();
    } catch (err) {
      alert('❌ ไม่สามารถเข้าสู่ระบบได้ กรุณาตรวจสอบ Username และ Password');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    try {
      // ส่ง Object ข้อมูลที่รวมค่า role: 'student' ไปให้หลังบ้าน
      await axios.post(`${API_URL}/auth/register`, registerForm);
      alert(`🎉 สมัครสมาชิกผู้ใช้ [${registerForm.username}] สำเร็จ! สามารถเข้าสู่ระบบได้เลยครับพี่`);
      setLoginForm({ username: registerForm.username, password: '' });
      setActiveTab('login-screen');
      // รีเซ็ตฟอร์มกลับเป็นค่าเริ่มต้นพร้อมกำหนด role เป็น student เสมอ
      setRegisterForm({ fullName: '', username: '', email: '', password: '', role: 'student' });
      loadBackendData();
    } catch (err) {
      alert('❌ ไม่สามารถสมัครสมาชิกได้ ชื่อผู้ใช้งาน/อีเมลนี้ อาจถูกใช้ไปแล้วในระบบ หรือข้อมูลไม่ครบถ้วน');
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!currentUser?._id) return;
    try {
      const updateData = { fullName: profileForm.fullName, avatar: profileForm.avatar };
      if (profileForm.password) updateData.password = profileForm.password;
      
      const res = await axios.put(`${API_URL}/users/${currentUser._id}/budget`, updateData);
      setCurrentUser(res.data);
      alert('✨ อัปเดตชื่อผู้แสดงผลและโปรไฟล์ส่วนตัวสำเร็จ!');
      loadBackendData();
    } catch (err) {
      alert('❌ ไม่สามารถอัปเดตข้อมูลโปรไฟล์ได้');
    }
  };


  // --- 🛠️ FUNCTIONS: รายรับ-รายจ่ายของนักศึกษา (Student CRUD) ---
  const handleSaveTransaction = async (e) => {
    e.preventDefault();
    if (txForm.amount <= 0) {
      alert('❌ จำนวนเงินต้องเป็นตัวเลขที่มากกว่า 0 บาท');
      return;
    }

    const txData = {
      userId: currentUser?._id || null,
      transaction_type: txForm.type,
      categoryId: txForm.categoryId || null,
      customCategory: customCategory || null,
      transaction_amount: Number(txForm.amount),
      transaction_memo: txForm.memo,
      transaction_date: txForm.date
    };

    try {
      if (txForm.id) {
        await axios.put(`${API_URL}/transactions/${txForm.id}`, txData);
        alert('📝 แก้ไขข้อมูลรายการเงินลง MongoDB สำเร็จ!');
      } else {
        await axios.post(`${API_URL}/transactions`, txData);
        alert('➕ บันทึกธุรกรรมใหม่ลงฐานข้อมูลสำเร็จ!');
      }
      setTxForm({ id: null, type: 'expense', categoryId: '', amount: '', memo: '', date: new Date().toISOString().substring(0,10) });
      setCustomCategory('');
      loadBackendData(); 
    } catch (err) {
      alert('❌ เกิดข้อผิดพลาดในการบันทึกข้อมูลธุรกรรม');
    }
  };

  const handleEditTxInit = (tx) => {
    setTxForm({
      id: tx._id,
      type: tx.transaction_type || tx.type,
      categoryId: tx.categoryId?._id || tx.categoryId || '',
      amount: tx.transaction_amount || tx.amount,
      memo: tx.transaction_memo || tx.memo || '',
      date: tx.transaction_date || tx.date
    });
    setCustomCategory(tx.customCategory || '');
    setActiveTab('student-wallet');
  };

  const handleDeleteTx = async (id) => {
    if (window.confirm("🗑️ คุณแน่ใจหรือไม่ที่จะลบรายการธุรกรรมการเงินนี้ออกถาวร?")) {
      try {
        await axios.delete(`${API_URL}/transactions/${id}`);
        alert('ลบรายการจากฐานข้อมูลสำเร็จ');
        loadBackendData();
      } catch (e) {
        alert('❌ ไม่สามารถลบข้อมูลได้');
      }
    }
  };

  const handleSaveBudget = async () => {
    if (!currentUser?._id) return;
    try {
      const res = await axios.put(`${API_URL}/users/${currentUser._id}/budget`, { monthlyBudget: Number(budgetInput) });
      setCurrentUser(res.data);
      setMonthlyBudget(res.data.monthlyBudget);
      setIsEditingBudget(false);
      alert('📉 อัปเดตวงเงินงบประมาณประจำเดือนลงคอลเลกชันเรียบร้อย!');
    } catch (err) {
      alert('❌ ไม่สามารถอัปเดตงบประมาณได้');
    }
  };


  // --- 🛠️ FUNCTIONS: จัดการคลังหมวดหมู่ (Admin CRUD) ---
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    const catData = {
      category_name: catForm.name,
      category_type: catForm.type,
      color: catForm.color,
      icon: catForm.icon,
      isActive: catForm.isActive
    };

    try {
      if (catForm.id) {
        await axios.put(`${API_URL}/categories/${catForm.id}`, catData);
        alert('📁 อัปเดตแก้ไขคลังหมวดหมู่ไปยังฐานข้อมูลสำเร็จ!');
      } else {
        await axios.post(`${API_URL}/categories`, catData);
        alert('📁 เพิ่มหมวดหมู่ใหม่ลงฐานข้อมูลส่วนกลางสำเร็จ!');
      }
      setCatForm({ id: null, name: '', type: 'expense', color: '#3b82f6', icon: '🍱', isActive: true });
      loadBackendData(); 
    } catch (err) {
      alert('❌ เกิดข้อผิดพลาดในการบันทึกหมวดหมู่');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (window.confirm("⚠️ ยืนยันการลบหมวดหมู่นี้ออกจากฐานข้อมูลระบบส่วนกลาง?")) {
      try {
        await axios.delete(`${API_URL}/categories/${id}`);
        alert('ลบหมวดหมู่จากฐานข้อมูลสำเร็จ');
        loadBackendData();
      } catch (e) {
        alert('❌ ไม่สามารถลบหมวดหมู่ได้');
      }
    }
  };


  // --- 📊 LOGIC: ระบบตัวกรองช่วงเวลา (Filter) และสรุปข้อมูลยอดเงิน ---
  const getFilteredTransactions = () => {
    const userDataTxs = transactions.filter(t => {
      if (userRole === 'admin') return true;
      const tUserId = t.userId?._id || t.userId;
      return tUserId === currentUser?._id;
    });

    return userDataTxs.filter(t => {
      const targetDateStr = t.transaction_date || t.date;
      if (!targetDateStr) return true;
      
      const txDate = new Date(targetDateStr);
      const today = new Date();
      
      if (dateFilter === 'today') return txDate.toDateString() === today.toDateString();
      if (dateFilter === 'week') {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(today.getDate() - 7);
        return txDate >= oneWeekAgo;
      }
      if (dateFilter === 'month') return txDate.getMonth() === today.getMonth() && txDate.getFullYear() === today.getFullYear();
      if (dateFilter === 'custom' && customStartDate && customEndDate) {
        const start = new Date(customStartDate);
        const end = new Date(customEndDate);
        return txDate >= start && txDate <= end;
      }
      return true; 
    });
  };

  const currentDisplayTxs = getFilteredTransactions();
  const incomeTotal = currentDisplayTxs.filter(t => (t.transaction_type || t.type) === 'income').reduce((s, t) => s + (t.transaction_amount || t.amount || 0), 0);
  const expenseTotal = currentDisplayTxs.filter(t => (t.transaction_type || t.type) === 'expense').reduce((s, t) => s + (t.transaction_amount || t.amount || 0), 0);
  const netBalance = incomeTotal - expenseTotal;

  const categorySummary = {};
  currentDisplayTxs.filter(t => (t.transaction_type || t.type) === 'expense').forEach(t => {
    const catName = t.categoryId?.category_name || t.categoryId?.name || t.customCategory || 'อื่นๆ';
    categorySummary[catName] = (categorySummary[catName] || 0) + (t.transaction_amount || t.amount || 0);
  });

  const filteredUsers = adminUsers.filter(u => u.fullName?.includes(searchUserQuery) || u.username?.includes(searchUserQuery));
  const filteredAdminCategories = categories.filter(c => (c.category_name || c.name || '').includes(searchCategoryQuery));

  return (
    <div style={styles.dashboardWrapper}>
      
      {/* 🟢 TOP BAR NAVBAR */}
      <header style={styles.topNavbar}>
        <div style={styles.navBrandBlock}>
          <button style={styles.menuToggleButton} onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>☰</button>
          <div style={styles.appMainLogo}>🎓 STUDENT WALLET DASHBOARD SYSTEM</div>
        </div>
        <div style={styles.navUserStatus}>
          {userRole !== 'guest' && currentUser && (
            <div style={styles.userBadge}>
              <span style={{marginRight:'8px', fontSize:'18px'}}>{currentUser.avatar || '🎓'}</span>
              <b style={{color: '#ffffff'}}>{currentUser.fullName}</b> 
              <span style={styles.roleLabel}>{userRole.toUpperCase()}</span>
            </div>
          )}
          {userRole !== 'guest' && (
            <button onClick={() => { setUserRole('guest'); setCurrentUser(null); setActiveTab('login-screen'); }} style={styles.logoutBtn}>Logout 🚪</button>
          )}
        </div>
      </header>

      <div style={styles.mainLayoutContainer}>
        
        {/* 📋 1. SIDEBAR MENU */}
        <aside style={{...styles.sidebarMenu, display: isMobileMenuOpen ? 'block' : styles.sidebarMenu.display}}>
          <div style={styles.sidebarSection}>
            <div style={styles.sidebarSectionTitle}>บทบาทปัจจุบัน: {userRole.toUpperCase()}</div>
            
            {userRole === 'guest' && (
              <>
                <button onClick={() => { setActiveTab('login-screen'); setIsMobileMenuOpen(false); }} style={{...styles.sidebarBtn, ...(activeTab==='login-screen'?styles.sidebarBtnActive:{})}}>🔐 เข้าสู่ระบบบัญชี</button>
                <button onClick={() => { setActiveTab('register-screen'); setIsMobileMenuOpen(false); }} style={{...styles.sidebarBtn, ...(activeTab==='register-screen'?styles.sidebarBtnActive:{})}}>📝 สมัครสมาชิกนศ.</button>
                <button onClick={() => { setActiveTab('guest-guide'); setIsMobileMenuOpen(false); }} style={{...styles.sidebarBtn, ...(activeTab==='guest-guide'?styles.sidebarBtnActive:{})}}>📖 คู่มือและคำแนะนำ</button>
              </>
            )}

            {userRole === 'student' && (
              <>
                <button onClick={() => { setActiveTab('student-wallet'); setIsMobileMenuOpen(false); }} style={{...styles.sidebarBtn, ...(activeTab==='student-wallet'?styles.sidebarBtnActive:{})}}>💰 บันทึกรายรับ-รายจ่าย</button>
                <button onClick={() => { setActiveTab('student-history'); setIsMobileMenuOpen(false); }} style={{...styles.sidebarBtn, ...(activeTab==='student-history'?styles.sidebarBtnActive:{})}}>📊 แผงควบคุมและสถิติ</button>
                <button onClick={() => { setActiveTab('student-profile'); setIsMobileMenuOpen(false); }} style={{...styles.sidebarBtn, ...(activeTab==='student-profile'?styles.sidebarBtnActive:{})}}>👤 จัดการโปรไฟล์ส่วนตัว</button>
              </>
            )}

            {userRole === 'admin' && (
              <>
                <button onClick={() => { setActiveTab('admin-categories'); setIsMobileMenuOpen(false); }} style={{...styles.sidebarBtn, ...(activeTab==='admin-categories'?styles.sidebarBtnActive:{})}}>📁 จัดการหมวดหมู่ส่วนกลาง</button>
                <button onClick={() => { setActiveTab('admin-users'); setIsMobileMenuOpen(false); }} style={{...styles.sidebarBtn, ...(activeTab==='admin-users'?styles.sidebarBtnActive:{})}}>👥 ตรวจสอบผู้ใช้งานระบบ</button>
              </>
            )}
          </div>
          <div style={styles.sidebarFooter}>v1.5.0 Database Connected</div>
        </aside>

        {/* 📄 2. MAIN CONTENT AREA */}
        <main style={styles.contentMainArea}>
          
          {/* ==================== GUEST INTERFACES ==================== */}
          {activeTab === 'login-screen' && (
            <div style={styles.centerFormContainer}>
              <div style={styles.whiteDashboardCard}>
                <h3 style={styles.cardMainTitle}>🔐 เข้าสู่ระบบบัญชีกระเป๋าเงิน</h3>
                <form onSubmit={handleLoginSubmit}>
                  <label style={styles.inputFormLabel}>ชื่อผู้ใช้งาน (Username) :</label>
                  <input type="text" style={styles.standardInput} placeholder="กรอก Username ของท่าน" required value={loginForm.username} onChange={e=>setLoginForm({...loginForm, username:e.target.value})} />
                  <label style={styles.inputFormLabel}>รหัสผ่านความปลอดภัย (Password) :</label>
                  <input type="password" style={styles.standardInput} placeholder="••••••••" required value={loginForm.password} onChange={e=>setLoginForm({...loginForm, password:e.target.value})} />
                  <button type="submit" style={styles.primaryActionBtn}>เข้าสู่ระบบเพื่อใช้งาน</button>
                </form>
                <button onClick={()=>setActiveTab('forgot-screen')} style={styles.textLinkBtn}>ลืมรหัสผ่านใช่หรือไม่? กู้คืนตรงนี้</button>
              </div>
            </div>
          )}

          {/* 🌟 หน้าจอสมัครสมาชิก แบบเอาฟิลด์เลือกบทบาท (Role) ออกตามสั่ง แต่ฝังระบบแอบส่งค่าไปเบื้องหลังเพื่อแก้ Error บล็อกไอดีซ้ำ */}
          {activeTab === 'register-screen' && (
            <div style={styles.centerFormContainer}>
              <div style={styles.whiteDashboardCard}>
                <h3 style={styles.cardMainTitle}>📝 สมัครสมาชิกนักศึกษาใหม่</h3>
                <form onSubmit={handleRegisterSubmit}>
                  <label style={styles.inputFormLabel}>ชื่อ - นามสกุลจริง :</label>
                  <input type="text" style={styles.standardInput} required placeholder="เช่น นายสมชาย รักเรียน" value={registerForm.fullName} onChange={e=>setRegisterForm({...registerForm, fullName:e.target.value})}/>
                  <label style={styles.inputFormLabel}>ชื่อผู้ใช้งาน (Username) :</label>
                  <input type="text" style={styles.standardInput} required placeholder="ตัวพิมพ์เล็กหรือตัวเลขความยาว 4 ตัวขึ้นไป" value={registerForm.username} onChange={e=>setRegisterForm({...registerForm, username:e.target.value})}/>
                  <label style={styles.inputFormLabel}>อีเมลติดต่อ :</label>
                  <input type="email" style={styles.standardInput} required placeholder="student@university.ac.th" value={registerForm.email} onChange={e=>setRegisterForm({...registerForm, email:e.target.value})}/>
                  <label style={styles.inputFormLabel}>กำหนดรหัสผ่านบัญชี :</label>
                  <input type="password" style={styles.standardInput} required placeholder="••••••••" value={registerForm.password} onChange={e=>setRegisterForm({...registerForm, password:e.target.value})}/>
                  
                  <button type="submit" style={{...styles.primaryActionBtn, backgroundColor:'#10b981'}}>สร้างบัญชีสมาชิกใหม่</button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'forgot-screen' && (
            <div style={styles.centerFormContainer}>
              <div style={styles.whiteDashboardCard}>
                <h3 style={styles.cardMainTitle}>🔑 กู้คืนรหัสผ่านระบบด้วยอีเมล</h3>
                <input type="email" style={styles.standardInput} placeholder="ระบุอีเมลที่ใช้ลงทะเบียนสมาชิก" value={forgotEmail} onChange={e=>setForgotEmail(e.target.value)} />
                <button onClick={()=>{alert('📨 ลิงก์รีเซ็ตรหัสผ่านจำลองจัดส่งไปยังอีเมลเรียบร้อย'); setActiveTab('login-screen');}} style={styles.primaryActionBtn}>ส่งลิงก์กู้คืนข้อมูล</button>
                <button onClick={()=>setActiveTab('login-screen')} style={styles.textLinkBtn}>กลับไปยังหน้าเข้าสู่ระบบ</button>
              </div>
            </div>
          )}

          {activeTab === 'guest-guide' && (
            <div style={styles.whiteDashboardCard}>
              <h3 style={styles.cardMainTitle}>📖 คำแนะนำฟังก์ชันการใช้งานระบบกระเป๋าเงินนักศึกษาเบื้องต้น</h3>
              <p style={{color:'#1e293b', fontSize:'14px', lineHeight:'1.7'}}>
                ยินดีต้อนรับเข้าสู่แอปพลิเคชันระบบกระเป๋าเงินดิจิทัลเพื่อควบคุมและสรุปสถิติค่าใช้จ่ายในแต่ละเดือนของนักศึกษา:
              </p>
              <ul style={{fontSize:'13px', color:'#334155', paddingLeft:'20px', lineHeight:'1.8'}}>
                <li><b>บันทึกจัดการธุรกรรมเงินสด (CRUD):</b> นักศึกษาสามารถ เพิ่ม เรียกดูข้อมูล แก้ไขฟิลด์ย้อนหลัง และสั่งลบรายการได้เอง</li>
                <li><b>ระบบตัวเลือกอีโมจิคลังส่วนกลาง:</b> มีเมนู Dropdown แนะนำสัญลักษณ์ไอคอนเพื่อความรวดเร็วและสวยงาม</li>
                <li><b>ระบบจำกัดวงเงินงบประมาณ (Budget Limit):</b> แจ้งเตือนทันทีเมื่อยอดรวมรายจ่ายในเดือนปัจจุบันเกินวงเงินที่กำหนดไว้</li>
              </ul>
            </div>
          )}

          {/* ==================== STUDENT INTERFACES ==================== */}
          {activeTab === 'student-wallet' && (
            <div style={styles.dashboardSplitGrid}>
              
              <div style={styles.whiteDashboardCard}>
                <h3 style={styles.cardMainTitle}> {txForm.id ? '📝 แก้ไขข้อมูลธุรกรรมกระเป๋าเงิน' : '➕ บันทึกข้อมูล รายรับ - รายจ่าย รายการใหม่'}</h3>
                <form onSubmit={handleSaveTransaction}>
                  <div style={{display:'flex', gap:'8px', marginBottom:'12px'}}>
                    <button type="button" onClick={()=>setTxForm({...txForm, type:'expense'})} style={{...styles.typeToggleButton, backgroundColor:txForm.type==='expense'?'#ef4444':'#e2e8f0', color:txForm.type==='expense'?'#fff':'#334155'}}>🛑 รายจ่าย (Expense)</button>
                    <button type="button" onClick={()=>setTxForm({...txForm, type:'income'})} style={{...styles.typeToggleButton, backgroundColor:txForm.type==='income'?'#10b981':'#e2e8f0', color:txForm.type==='income'?'#fff':'#334155'}}>🟢 รายรับ (Income)</button>
                  </div>

                  <label style={styles.inputFormLabel}>เลือกหมวดหมู่จากคลังส่วนกลางที่แอดมินสร้างไว้ :</label>
                  <select style={styles.standardInput} value={txForm.categoryId} onChange={e=>setTxForm({...txForm, categoryId:e.target.value})}>
                    <option value="">-- ดึงข้อมูลคลังจากฐานข้อมูลระบบ --</option>
                    {categories.filter(c => (c.category_type || c.type) === txForm.type).map(c => (
                      <option key={c._id} value={c._id}>{c.icon} {c.category_name || c.name}</option>
                    ))}
                  </select>

                  <label style={styles.inputFormLabel}>หรือเลือกอีโมจิและพิมพ์ชื่อหมวดหมู่ระบุเองอิสระ :</label>
                  <div style={{display:'flex', gap:'8px', marginBottom:'14px'}}>
                    <select style={{...styles.standardInput, marginBottom:0, width:'95px'}} value={customCategory.substring(0,2)} onChange={e=>setCustomCategory(e.target.value + customCategory.replace(/[\u2000-\u3000\ud83c\ud83d\ud83e]/g, ''))}>
                      {EMOJI_OPTIONS.map(em => <option key={em} value={em}>{em}</option>)}
                    </select>
                    <input type="text" style={{...styles.standardInput, marginBottom:0, flex:1}} placeholder="พิมพ์ชื่อหมวดหมู่ที่ต้องการกำหนดเอง" value={customCategory} onChange={e=>setCustomCategory(e.target.value)} />
                  </div>

                  <label style={styles.inputFormLabel}>จำนวนเงินธุรกรรม (บาท) :</label>
                  <input type="number" style={styles.standardInput} required placeholder="ต้องกรอกเป็นตัวเลขและมากกว่า 0 บาท" value={txForm.amount} onChange={e=>setTxForm({...txForm, amount:e.target.value})} />

                  <label style={styles.inputFormLabel}>บันทึกช่วยจำ (Memo) :</label>
                  <input type="text" style={styles.standardInput} placeholder="พิมพ์รายละเอียดช่วยจำเพิ่มเติม" value={txForm.memo} onChange={e=>setTxForm({...txForm, memo:e.target.value})} />

                  <label style={styles.inputFormLabel}>วันที่ทำรายการ (เลือกวันย้อนหลังได้) :</label>
                  <input type="date" style={styles.standardInput} required value={txForm.date} onChange={e=>setTxForm({...txForm, date:e.target.value})} />

                  <button type="submit" style={styles.primaryActionBtn}>{txForm.id ? 'ยืนยันการบันทึกข้อมูลที่แก้ไข' : 'บันทึกธุรกรรมลงประวัติฐานข้อมูล'}</button>
                  {txForm.id && (
                    <button type="button" onClick={()=>setTxForm({ id: null, type: 'expense', categoryId: '', amount: '', memo: '', date: new Date().toISOString().substring(0,10) })} style={{...styles.primaryActionBtn, backgroundColor:'#64748b', marginTop:'6px'}}>ยกเลิกการแก้ไข</button>
                  )}
                </form>
              </div>

              <div style={styles.whiteDashboardCard}>
                <h3 style={styles.cardMainTitle}>🎯 จัดการตั้งค่างบประมาณรายจ่ายจำกัดรายเดือน</h3>
                <div style={styles.budgetDisplayBlock}>
                  <div style={{fontSize:'13px', color:'#475569'}}>รายจ่ายสะสมเดือนนี้ / วงเงินงบประมาณที่จำกัดไว้:</div>
                  <div style={{fontSize:'22px', fontWeight:'bold', color:'#1e293b', marginTop:'4px'}}>
                    {expenseTotal.toLocaleString()} ฿ / {monthlyBudget.toLocaleString()} ฿
                  </div>
                  
                  <div style={styles.progressBarWrapper}>
                    <div style={{...styles.progressBarFill, width:`${monthlyBudget > 0 ? Math.min((expenseTotal/monthlyBudget)*100, 100) : 0}%`, backgroundColor:expenseTotal > monthlyBudget ? '#ef4444' : '#a855f7'}}></div>
                  </div>
                  {monthlyBudget > 0 && expenseTotal > monthlyBudget && <p style={styles.warningText}>⚠️ แจ้งเตือนภัย: ยอดรวมรายจ่ายของคุณเกินวงเงินงบประมาณที่กำหนดในเดือนนี้แล้ว!</p>}
                </div>

                {!isEditingBudget ? (
                  <button onClick={()=>{setIsEditingBudget(true); setBudgetInput(monthlyBudget);}} style={{...styles.primaryActionBtn, backgroundColor:'#7c3aed'}}>⚙️ แก้ไขตั้งค่ายอดงบประมาณรายเดือนใหม่</button>
                ) : (
                  <div style={{marginTop:'10px'}}>
                    <label style={styles.inputFormLabel}>ระบุงบประมาณข้อจำกัดใหม่ (บาท):</label>
                    <input type="number" style={styles.standardInput} value={budgetInput} onChange={e=>setBudgetInput(Number(e.target.value))} />
                    <div style={{display:'flex', gap:'6px'}}>
                      <button onClick={handleSaveBudget} style={{...styles.tableActionBtn, backgroundColor:'#10b981', color:'#fff', flex:1, padding:'10px', fontSize:'12px'}}>บันทึกงบประมาณ</button>
                      <button onClick={()=>setIsEditingBudget(false)} style={{...styles.tableActionBtn, backgroundColor:'#64748b', color:'#fff', flex:1, padding:'10px', fontSize:'12px'}}>ยกเลิก</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'student-history' && (
            <div>
              <div style={styles.whiteDashboardCard}>
                <h4 style={{margin:'0 0 10px 0', fontSize:'14px', color:'#1e293b'}}>🔍 แผงควบคุมระบบกรองช่วงเวลาข้อมูล (Filter & Analytics)</h4>
                <div style={styles.filterButtonGroup}>
                  <button onClick={()=>setDateFilter('all')} style={{...styles.filterOptionBtn, backgroundColor:dateFilter==='all'?'#1e3a8a':'#e2e8f0', color:dateFilter==='all'?'#fff':'#334155'}}>แสดงทั้งหมด</button>
                  <button onClick={()=>setDateFilter('today')} style={{...styles.filterOptionBtn, backgroundColor:dateFilter==='today'?'#1e3a8a':'#e2e8f0', color:dateFilter==='today'?'#fff':'#334155'}}>เฉพาะวันนี้</button>
                  <button onClick={()=>setDateFilter('week')} style={{...styles.filterOptionBtn, backgroundColor:dateFilter==='week'?'#1e3a8a':'#e2e8f0', color:dateFilter==='week'?'#fff':'#334155'}}>7 วันล่าสุด</button>
                  <button onClick={()=>setDateFilter('month')} style={{...styles.filterOptionBtn, backgroundColor:dateFilter==='month'?'#1e3a8a':'#e2e8f0', color:dateFilter==='month'?'#fff':'#334155'}}>เดือนปัจจุบัน</button>
                  <button onClick={()=>setDateFilter('custom')} style={{...styles.filterOptionBtn, backgroundColor:dateFilter==='custom'?'#1e3a8a':'#e2e8f0', color:dateFilter==='custom'?'#fff':'#334155'}}>กำหนดช่วงวันที่เอง 📅</button>
                </div>

                {dateFilter === 'custom' && (
                  <div style={styles.customDateRangeRow}>
                    <div>
                      <span style={{fontSize:'12px'}}>เริ่มวันที่ :</span>
                      <input type="date" style={styles.standardInput} value={customStartDate} onChange={e=>setCustomStartDate(e.target.value)} />
                    </div>
                    <div>
                      <span style={{fontSize:'12px'}}>สิ้นสุดวันที่ :</span>
                      <input type="date" style={styles.standardInput} value={customEndDate} onChange={e=>setCustomEndDate(e.target.value)} />
                    </div>
                  </div>
                )}
              </div>

              <div style={styles.analyticsStatsRow}>
                <div style={styles.analyticsCard}>
                  <span style={{fontSize:'13px', color:'#64748b'}}>💰 ยอดเงินคงเหลือสุทธิปัจจุบัน</span>
                  <div style={{fontSize:'26px', fontWeight:'bold', color:netBalance >= 0 ? '#10b981':'#ef4444', marginTop:'5px'}}>{netBalance.toLocaleString()} ฿</div>
                </div>
                <div style={styles.analyticsCard}>
                  <span style={{fontSize:'13px', color:'#64748b'}}>📊 สัดส่วนสถิติการใช้จ่ายแยกรายหมวดหมู่</span>
                  <div style={{marginTop:'10px'}}>
                    {Object.keys(categorySummary).length === 0 ? <p style={{fontSize:'12px', color:'#64748b'}}>ไม่มีข้อมูลบันทึกรายจ่ายในช่วงเวลานี้</p> : null}
                    {Object.entries(categorySummary).map(([name, val]) => (
                      <div key={name} style={{fontSize:'12px', marginBottom:'5px', display:'flex', justifyContent:'space-between'}}>
                        <span>📁 {name} :</span>
                        <b>{val.toLocaleString()} ฿ ({expenseTotal > 0 ? ((val/expenseTotal)*100).toFixed(1) : 0}%)</b>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={styles.whiteDashboardCard}>
                <h3 style={styles.cardMainTitle}>📋 ตารางข้อมูลประวัติธุรกรรมไทม์ไลน์รายรับ-รายจ่าย</h3>
                <div style={{overflowX:'auto'}}>
                  <table style={styles.standardTable}>
                    <thead>
                      <tr style={{backgroundColor:'#f1f5f9'}}>
                        <th style={styles.tableHeaderCell}>วันที่</th>
                        <th style={styles.tableHeaderCell}>หมวดหมู่</th>
                        <th style={styles.tableHeaderCell}>บันทึกช่วยจำ (Memo)</th>
                        <th style={styles.tableHeaderCell}>ประเภท</th>
                        <th style={styles.tableHeaderCell}>จำนวนเงิน</th>
                        <th style={styles.tableHeaderCell}>การจัดการเครื่องมือ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentDisplayTxs.map(t => {
                        const txType = t.transaction_type || t.type;
                        const txAmount = t.transaction_amount || t.amount || 0;
                        const txDate = t.transaction_date || t.date;
                        return (
                          <tr key={t._id} style={styles.tableBodyRow}>
                            <td style={styles.tableBodyCell}>{txDate}</td>
                            <td style={styles.tableBodyCell}>
                              {t.categoryId?.icon || '📝'} {t.categoryId?.category_name || t.categoryId?.name || t.customCategory || 'ทั่วไป'}
                            </td>
                            <td style={styles.tableBodyCell}>{t.transaction_memo || t.memo || '-'}</td>
                            <td style={styles.tableBodyCell}>
                              <span style={{...styles.badge, backgroundColor:txType==='income'?'#d1fae5':'#fee2e2', color:txType==='income'?'#065f46':'#991b1b'}}>
                                {txType === 'income' ? 'รายรับ' : 'รายจ่าย'}
                              </span>
                            </td>
                            <td style={{...styles.tableBodyCell, fontWeight:'bold', color:txType==='income'?'#10b981':'#ef4444'}}>
                              {txType === 'income' ? '+' : '-'}{txAmount.toLocaleString()} ฿
                            </td>
                            <td style={styles.tableBodyCell}>
                              <button onClick={()=>handleEditTxInit(t)} style={{...styles.tableActionBtn, backgroundColor:'#3b82f6', color:'#fff'}}>แก้ไข</button>
                              <button onClick={()=>handleDeleteTx(t._id)} style={{...styles.tableActionBtn, backgroundColor:'#ef4444', color:'#fff'}}>ลบออก</button>
                            </td>
                          </tr>
                        );
                      })}
                      {currentDisplayTxs.length === 0 && (
                        <tr>
                          <td colSpan="6" style={{textAlign:'center', padding:'25px', color:'#94a3b8', fontSize:'13px'}}>📭 ยังไม่มีข้อมูลธุรกรรมบันทึกในช่วงเวลานี้</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'student-profile' && (
            <div style={styles.centerFormContainer}>
              <div style={styles.whiteDashboardCard}>
                <h3 style={styles.cardMainTitle}>👤 จัดการโปรไฟล์ส่วนตัวนักศึกษา</h3>
                <form onSubmit={handleUpdateProfile}>
                  <label style={styles.inputFormLabel}>เลือกรูปภาพโปรไฟล์เป็นสัญลักษณ์อิโมจิ (Emoji Avatar) :</label>
                  <select style={styles.standardInput} value={profileForm.avatar} onChange={e=>setProfileForm({...profileForm, avatar:e.target.value})}>
                    <option value="🎓">🎓 นักศึกษา</option>
                    <option value="🧑‍💻">🧑‍💻 นักพัฒนาโปรแกรม</option>
                    <option value="🦊">🦊 สุนัขจิ้งจอกคล่องแคล่ว</option>
                    <option value="⭐">⭐ ดาวนำโชคความสำเร็จ</option>
                  </select>

                  <label style={styles.inputFormLabel}>ชื่อที่ต้องการให้แสดงผลในแผงระบบ (Display Name) :</label>
                  <input type="text" style={styles.standardInput} value={profileForm.fullName} onChange={e=>setProfileForm({...profileForm, fullName:e.target.value})}/>
                  
                  <label style={styles.inputFormLabel}>เปลี่ยนรหัสผ่านรหัสลับใหม่ (ปล่อยว่างหากต้องการใช้รหัสเดิม) :</label>
                  <input type="password" style={styles.standardInput} placeholder="ระบุรหัสผ่านใหม่ที่ต้องการอัปเดตความปลอดภัย" value={profileForm.password} onChange={e=>setProfileForm({...profileForm, password:e.target.value})}/>
                  
                  <button type="submit" style={styles.primaryActionBtn}>บันทึกอัปเดตโปรไฟล์ส่วนตัว</button>
                </form>
              </div>
            </div>
          )}

          {/* ==================== ADMIN INTERFACES ==================== */}
          {activeTab === 'admin-categories' && (
            <div style={styles.dashboardSplitGrid}>
              <div style={styles.whiteDashboardCard}>
                <h3 style={styles.cardMainTitle}>📁 {catForm.id ? '📝 แก้ไขหมวดหมู่ระบบส่งเข้าหลังบ้าน' : '📁 สร้างหมวดหมู่รายรับ-รายจ่ายส่วนกลาง'}</h3>
                <form onSubmit={handleSaveCategory}>
                  <label style={styles.inputFormLabel}>ชื่อหมวดหมู่รายการสารสนเทศ :</label>
                  <input type="text" style={styles.standardInput} required placeholder="เช่น ค่าบำรุงการศึกษา, ค่าน้ำไฟหอพัก" value={catForm.name} onChange={e=>setCatForm({...catForm, name:e.target.value})} />

                  <label style={styles.inputFormLabel}>ประเภทหมวดหมู่หลัก :</label>
                  <select style={styles.standardInput} value={catForm.type} onChange={e=>setCatForm({...catForm, type:e.target.value})}>
                    <option value="expense">รายจ่าย (Expense)</option>
                    <option value="income">รายรับ (Income)</option>
                  </select>

                  <label style={styles.inputFormLabel}>เลือกไอคอน / อีโมจิประจำหมวดหมู่ :</label>
                  <div style={{display:'flex', gap:'8px', marginBottom:'14px'}}>
                    <select style={{...styles.standardInput, marginBottom:0, flex:1}} value={catForm.icon} onChange={e=>setCatForm({...catForm, icon:e.target.value})}>
                      {EMOJI_OPTIONS.map(emoji => (
                        <option key={emoji} value={emoji}>{emoji} สัญลักษณ์ประกอบข้อมูล</option>
                      ))}
                    </select>
                    <div style={styles.emojiPreviewBlock}>{catForm.icon}</div>
                  </div>

                  <label style={styles.inputFormLabel}>หรือพิมพ์ระบุอีโมจิอื่นๆ เพิ่มเติมเองได้อิสระ :</label>
                  <input type="text" style={styles.standardInput} placeholder="พิมพ์ระบุเพิ่มเติมได้กรณีไม่มีบน Dropdown ด้านบน" value={catForm.icon} onChange={e=>setCatForm({...catForm, icon:e.target.value})} />

                  <label style={styles.inputFormLabel}>เลือกโค้ดสีระบุกำกับตารางและบล็อก :</label>
                  <input type="color" style={{...styles.standardInput, height:'42px', padding:'2px'}} value={catForm.color} onChange={e=>setCatForm({...catForm, color:e.target.value})} />

                  <button type="submit" style={{...styles.primaryActionBtn, backgroundColor:'#0f172a'}}>💾 ยืนยันบันทึกส่งข้อมูลเข้าฐานข้อมูลกลาง</button>
                </form>
              </div>

              <div style={styles.whiteDashboardCard}>
                <h3 style={styles.cardMainTitle}>📁 รายการคลังหมวดหมู่ทั้งหมดในดาต้าเบสระบบ</h3>
                <input type="text" placeholder="🔍 ค้นหาหมวดหมู่ด้วยคำค้นหาชื่อ..." style={{...styles.standardInput, marginBottom:'12px'}} value={searchCategoryQuery} onChange={e=>setSearchCategoryQuery(e.target.value)} />
                
                <div style={{overflowX:'auto'}}>
                  <table style={styles.standardTable}>
                    <thead>
                      <tr style={{backgroundColor:'#f1f5f9'}}>
                        <th style={styles.tableHeaderCell}>ไอคอน/สี</th>
                        <th style={styles.tableHeaderCell}>ชื่อหมวดหมู่ระบบ</th>
                        <th style={styles.tableHeaderCell}>ประเภทธุรกรรม</th>
                        <th style={styles.tableHeaderCell}>สถานะระบบ</th>
                        <th style={styles.tableHeaderCell}>การจัดการเครื่องมือ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAdminCategories.map(c => {
                        const catName = c.category_name || c.name || '';
                        const catType = c.category_type || c.type || '';
                        return (
                          <tr key={c._id} style={styles.tableBodyRow}>
                            <td style={styles.tableBodyCell}>
                              <span style={{padding:'6px 10px', borderRadius:'6px', backgroundColor:c.color || '#3b82f6', color:'#fff', fontWeight:'bold', fontSize:'15px'}}>{c.icon || '📁'}</span>
                            </td>
                            <td style={styles.tableBodyCell}><b>{catName}</b></td>
                            <td style={styles.tableBodyCell}>{catType==='income'?'รายรับ':'รายจ่าย'}</td>
                            <td style={styles.tableBodyCell}>
                              <span style={{...styles.badge, backgroundColor:c.isActive!==false?'#d1fae5':'#cbd5e1', color:c.isActive!==false?'#065f46':'#475569'}}>
                                {c.isActive !== false ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                              </span>
                            </td>
                            <td style={styles.tableBodyCell}>
                              <button onClick={()=>setCatForm({ id:c._id, name:catName, type:catType, color:c.color || '#3b82f6', icon:c.icon || '📁', isActive:c.isActive!==false })} style={{...styles.tableActionBtn, backgroundColor:'#f59e0b', color:'#fff'}}>แก้ไข</button>
                              <button onClick={()=>handleDeleteCategory(c._id)} style={{...styles.tableActionBtn, backgroundColor:'#ef4444', color:'#fff'}}>ลบออก</button>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredAdminCategories.length === 0 && (
                        <tr>
                          <td colSpan="5" style={{textAlign:'center', padding:'20px', color:'#94a3b8'}}>📭 ไม่มีข้อมูลหมวดหมู่ในฐานข้อมูลหลังบ้านคลังระบบ</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'admin-users' && (
            <div style={styles.whiteDashboardCard}>
              <h3 style={styles.cardMainTitle}>👥 ตารางตรวจสอบและค้นหารายชื่อบัญชีผู้ใช้งานระบบทั้งหมด</h3>
              
              <div style={styles.adminStatsBanner}>
                📊 <b>สถิติข้อมูลแผงควบคุมหลักระบบ:</b> จำนวนผู้ใช้งานทั้งหมดในระบบ <b>{adminStats.userCount}</b> ราย | จำนวนธุรกรรมการเงินสะสมสุทธิ <b>{adminStats.txCount}</b> รายการ
              </div>

              <input type="text" placeholder="🔍 ค้นหาผู้ใช้ด้วยการพิมพ์ชื่อ-นามสกุล หรือชื่อผู้ใช้งาน (Username)..." style={styles.standardInput} value={searchUserQuery} onChange={e=>setSearchUserQuery(e.target.value)} />

              <div style={{overflowX:'auto'}}>
                <table style={styles.standardTable}>
                  <thead>
                    <tr style={{backgroundColor:'#f1f5f9'}}>
                      <th style={styles.tableHeaderCell}>ไอดีผู้ใช้งาน</th>
                      <th style={styles.tableHeaderCell}>ชื่อ - นามสกุลจริง</th>
                      <th style={styles.tableHeaderCell}>ชื่อสำหรับล็อกอิน (Username)</th>
                      <th style={styles.tableHeaderCell}>สิทธิ์ระบบงาน</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map(u => (
                      <tr key={u._id} style={styles.tableBodyRow}>
                        <td style={styles.tableBodyCell}>{u._id}</td>
                        <td style={styles.tableBodyCell}><b>{u.fullName}</b></td>
                        <td style={styles.tableBodyCell}><code style={{backgroundColor:'#f1f5f9', padding:'2px 6px', borderRadius:'4px'}}>{u.username}</code></td>
                        <td style={styles.tableBodyCell}>
                          <span style={{...styles.badge, backgroundColor:u.role==='admin'?'#fee2e2':'#dbeafe', color:u.role==='admin'?'#991b1b':'#1e40af'}}>{u.role}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

// 🎨 DESIGN SYSTEM STYLES (CSS-in-JS สำหรับตกแต่งความสวยงามของหน้าจอ)
const styles = {
  dashboardWrapper: { display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#f8fafc', color: '#1e293b', fontFamily: '"Segoe UI", Roboto, Helvetica, sans-serif' },
  topNavbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1e3a8a', padding: '14px 24px', color: '#fff', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' },
  navBrandBlock: { display: 'flex', alignItems: 'center', gap: '12px' },
  menuToggleButton: { display: 'none', backgroundColor: 'transparent', border: 'none', color: '#fff', fontSize: '20px', cursor: 'pointer', '@media (maxWidth: 768px)': { display: 'block' } },
  appMainLogo: { fontSize: '15px', fontWeight: 'bold', letterSpacing: '0.5px' },
  navUserStatus: { display: 'flex', alignItems: 'center', gap: '15px' },
  userBadge: { display: 'flex', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', padding: '6px 14px', borderRadius: '20px', fontSize: '13px' },
  roleLabel: { marginLeft: '8px', fontSize: '10px', backgroundColor: '#f59e0b', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' },
  logoutBtn: { backgroundColor: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer', fontWeight: 'bold' },
  
  mainLayoutContainer: { display: 'flex', flex: 1 },
  
  sidebarMenu: { width: '255px', backgroundColor: '#0f172a', padding: '24px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRight: '1px solid #1e293b' },
  sidebarSection: { display: 'flex', flexDirection: 'column', gap: '6px' },
  sidebarSectionTitle: { fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: '#64748b', paddingLeft: '10px', marginBottom: '8px' },
  sidebarBtn: { width: '100%', textAlign: 'left', padding: '12px', backgroundColor: 'transparent', border: 'none', borderRadius: '8px', color: '#94a3b8', fontSize: '13px', cursor: 'pointer', transition: 'all 0.2s' },
  sidebarBtnActive: { backgroundColor: '#1e3a8a', color: '#fff', fontWeight: 'bold' },
  sidebarFooter: { textAlign: 'center', fontSize: '11px', color: '#475569' },

  contentMainArea: { flex: 1, padding: '24px', backgroundColor: '#f1f5f9', overflowY: 'auto' },
  centerFormContainer: { maxWidth: '460px', margin: '40px auto 0 auto', width: '100%' },
  whiteDashboardCard: { backgroundColor: '#ffffff', borderRadius: '12px', padding: '24px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0', marginBottom: '20px' },
  cardMainTitle: { fontSize: '15px', fontWeight: 'bold', color: '#0f172a', margin: '0 0 16px 0', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' },
  
  inputFormLabel: { display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#334155', marginBottom: '6px', textAlign:'left' },
  standardInput: { width: '100%', padding: '11px', marginBottom: '14px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '13px', color: '#000000', backgroundColor: '#ffffff' },
  emojiPreviewBlock: { width: '45px', height: '42px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' },
  primaryActionBtn: { width: '100%', padding: '12px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' },
  textLinkBtn: { background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontSize: '12px', textDecoration: 'underline', display: 'block', margin: '12px auto 0 auto' },
  
  dashboardSplitGrid: { display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px' },
  typeToggleButton: { flex: 1, padding: '10px', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' },

  budgetDisplayBlock: { backgroundColor: '#fafafa', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '14px' },
  progressBarWrapper: { width: '100%', backgroundColor: '#e2e8f0', height: '10px', borderRadius: '5px', marginTop: '10px', overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: '5px', transition: 'width 0.4s ease' },
  warningText: { color: '#ef4444', fontSize: '12px', fontWeight: 'bold', margin: '10px 0 0 0' },

  filterButtonGroup: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' },
  filterOptionBtn: { padding: '8px 14px', border: 'none', borderRadius: '6px', fontSize: '12px', cursor: 'pointer' },
  customDateRangeRow: { display: 'flex', gap: '10px', marginTop: '10px' },

  analyticsStatsRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' },
  analyticsCard: { backgroundColor: '#fff', borderRadius: '12px', padding: '20px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0' },

  standardTable: { width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' },
  tableHeaderCell: { padding: '12px', borderBottom: '2px solid #e2e8f0', color: '#475569', fontWeight: 'bold' },
  tableBodyRow: { borderBottom: '1px solid #e2e8f0', backgroundColor: '#ffffff', '&:hover': { backgroundColor: '#f8fafc' } },
  tableBodyCell: { padding: '12px', color: '#334155' },
  tableActionBtn: { border: 'none', padding: '5px 10px', borderRadius: '4px', fontSize: '11px', cursor: 'pointer', marginRight: '4px' },
  badge: { padding: '4px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', display: 'inline-block' },
  adminStatsBanner: { backgroundColor: '#eff6ff', padding: '12px', borderRadius: '6px', color: '#1e40af', fontSize: '12px', marginBottom: '14px', borderLeft: '4px solid #2563eb' }
};

export default App;