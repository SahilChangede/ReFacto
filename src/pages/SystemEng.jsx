import React, { useState, useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faSpinner } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import './SystemEng.css';
import logo from '../assets/SAMSAN_Logo.png';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
} from 'chart.js';
import { Bar, Pie, Line, Doughnut } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

const SystemEng = () => {
  const [userInfo, setUserInfo] = useState({
    email: '',
    filename: ''
  });

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userInitial, setUserInitial] = useState('');
  const [userDepartment, setUserDepartment] = useState('');
  const [userOrganization, setUserOrganization] = useState('');
  const [isDphead, setIsDphead] = useState(false);
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    const email = localStorage.getItem('orgUserEmail') || '';
    const name = localStorage.getItem('orgUserName') || '';
    const department = localStorage.getItem('orgUserDepartment') || '';
    const organization = localStorage.getItem('orgUserOrganization') || '';
    const isDphead = localStorage.getItem('orgUserIsDphead') === '1';
    const filename = localStorage.getItem('selectedFile') || '';

    setUserEmail(email);
    setUserName(name);
    setUserDepartment(department);
    setUserOrganization(organization);
    setIsDphead(isDphead);
    setSelectedFile(filename);
    
    // Update userInfo state
    setUserInfo({
      email: email,
      filename: filename
    });
  }, []);

  // View states
  const [currentView, setCurrentView] = useState('usecase'); // Changed default to usecase
  const [displayMode, setDisplayMode] = useState('graph'); // default open graphical view

  // Data states
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState('');
  const [requirements, setRequirements] = useState([]);
  const [testcases, setTestcases] = useState([]);
  const [usecases, setUsecases] = useState([]); // Add usecases state
  const [modules, setModules] = useState([]);
  const [categories, setCategories] = useState([]);
  const [requirementCount, setRequirementCount] = useState(0);
  const [displayRequirements, setDisplayRequirements] = useState([]);
  const [displayTestcases, setDisplayTestcases] = useState([]);
  const [displayUsecases, setDisplayUsecases] = useState([]); // Add display usecases state

  // Tree-like sidebar state
  const [expandedModules, setExpandedModules] = useState(new Set());
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedModule, setSelectedModule] = useState('');

  // UI states
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, type: '', data: null });
  const [contextMenu1, setContextMenu1] = useState({ visible: false, x: 0, y: 0, category: '', module: '' });
  const [statusContextMenu, setStatusContextMenu] = useState({ visible: false, x: 0, y: 0, data: null });
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTraceabilityModal, setShowTraceabilityModal] = useState(false);
  const [showRequirementDumpModal, setShowRequirementDumpModal] = useState(false);
  const [showTestcaseDumpModal, setShowTestcaseDumpModal] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showDumpOptionsModal, setShowDumpOptionsModal] = useState(false);
  const [showDumpFormatModal, setShowDumpFormatModal] = useState(false);
  const [showCategorySelectionModal, setShowCategorySelectionModal] = useState(false);
  const [dumpType, setDumpType] = useState(''); // 'requirement' or 'testcase'
  const [selectedDumpOption, setSelectedDumpOption] = useState(''); // 'all' or 'categories'
  const [processing, setProcessing] = useState(false);
  const [alertMsg, setAlertMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingFile, setDeletingFile] = useState(''); // Track which file is being deleted
  const [showFileDropdown, setShowFileDropdown] = useState(false); // Track dropdown visibility
  
  // Project name selection
  const [showProjectNameModal, setShowProjectNameModal] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [availableProjects, setAvailableProjects] = useState([]);
  
  // Enhanced Modal states
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionModalConfig, setActionModalConfig] = useState({
    type: '', // 'input', 'confirm', 'form'
    title: '',
    message: '',
    inputs: [], // Array of input configurations
    onConfirm: null,
    onCancel: null,
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    data: null
  });
  const [modalInputs, setModalInputs] = useState({});

  // Form states
  const [uploadForm, setUploadForm] = useState({ file: null, category: '', module: '' });
  const [addForm, setAddForm] = useState({});
  const [updateForm, setUpdateForm] = useState({});
  const [cloneForm, setCloneForm] = useState({});
  const [moveForm, setMoveForm] = useState({});
  const [currentCategory, setCurrentCategory] = useState('');
  const [currentModule, setCurrentModule] = useState('');

  // Initialize component
  useEffect(() => {
    fetchFiles();
    checkProjectName();
  }, []);

  useEffect(() => {
    if (userEmail && selectedFile) {
      fetchRequirements();
      fetchTestcases();
      fetchUsecases(); // Add fetch usecases
      countRequirements();
    }
  }, [userEmail, selectedFile]);

  // Update userInfo when selectedFile changes
  useEffect(() => {
    setUserInfo(prev => ({
      ...prev,
      filename: selectedFile
    }));
  }, [selectedFile]);

  // API Functions with filename and emailid
  const getApiParams = () => ({
    filename: selectedFile,
    emailid: userEmail,
    projectName: projectName
  });

  // Basic API functions
  const fetchFiles = async () => {
    try {
      setProcessing(true);

      const response = await axios.post('http://localhost:5000/documentlist', {
        organization_name: localStorage.getItem('orgUserOrganization'),
        department: localStorage.getItem('orgUserDepartment'),
        type_application: 'SystemEnginer',
        project_name: projectName 
      });

      if (response.data.error) {
        showAlert('Error fetching files: ' + response.data.error, 'error');
      } else {
        setFiles(response.data.filenames || []);  // make sure this matches backend key
      }

    } catch (error) {
      showAlert('Error fetching files: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };
  // Update requirement
  const updateRequirement = async (data) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/update_requirement', {
        ...data,
        fileName: selectedFile,       
        emailId: userEmail,
        project_name: projectName        
      });
      if (response.data.success) {
        showAlert('Requirement updated successfully', 'success');
        fetchRequirements();
        setShowUpdateModal(false);
      }
    } catch (error) {
      showAlert('Error updating requirement: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Delete requirement
  const deleteRequirement = async (reqText, reqGroupName) => {
    if (window.confirm(`Are you sure you want to delete ${reqText}?`)) {
      try {
        setProcessing(true);
        const response = await axios.post('http://localhost:5000/delete_requirement', {
          req_text: reqText,
          reqGroupName: reqGroupName,
          emailId: userEmail,
          file_name: selectedFile,
          project_name: projectName
        });
        if (response.data.success) {
          showAlert('Requirement deleted successfully', 'success');
          fetchRequirements();
        }
      } catch (error) {
        showAlert('Error deleting requirement: ' + error.message, 'error');
      } finally {
        setProcessing(false);
      }
    }
  };

  // Add requirement
  const addRequirement = async (data) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/add_requirement', {
        ...data,
        fileName: selectedFile,       
        emailId: userEmail,
        project_name: projectName 
      });
      if (response.data.success) {
        showAlert('Requirement added successfully', 'success');
        fetchRequirements();
        setShowAddModal(false);
      }
    } catch (error) {
      showAlert('Error adding requirement: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Clone requirement
  const cloneRequirement = async (reqId, groupName) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/clone_requirement', {
        reqId: reqId,
        gropName: groupName,
        fileName: selectedFile,       
        emailId: userEmail,
      });
      if (response.data.success) {
        showAlert('Requirement cloned successfully', 'success');
        fetchRequirements();
        setShowCloneModal(false);
      }
    } catch (error) {
      showAlert('Error cloning requirement: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Move requirement
  const moveRequirement = async (reqId, groupName) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/move_requirement', {
        reqId: reqId,
        gropName: groupName,
        fileName: selectedFile,       
        emailId: userEmail,
      });
      if (response.data.success) {
        showAlert('Requirement moved successfully', 'success');
        fetchRequirements();
        setShowMoveModal(false);
      }
    } catch (error) {
      showAlert('Error moving requirement: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Delete requirement categories
  const deleteRequirementCategories = async (groupName, module) => {
    if (window.confirm(`Are you sure you want to delete ${groupName} from ${module}?`)) {
      try {
        setProcessing(true);
        const response = await axios.post('http://localhost:5000/delete_requirement_categories', {
          group_name: groupName,
          module: module,
          emailId: userEmail,
          file_name: selectedFile
        });

        if (response.data.success) {
          showAlert('Categories deleted successfully', 'success');
          fetchRequirements();
        } else {
          showAlert('Deletion failed', 'error');
        }
      } catch (error) {
        showAlert('Error deleting categories: ' + error.message, 'error');
      } finally {
        setProcessing(false);
      }
    }
  };


  const renameCategories = async (module, category, newCategoryName) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/rename_categories', {
        module,
        category,
        newCategoryName,
        emailId: userEmail,
        file_name: selectedFile
      });

      if (response.data.success) {
        showAlert('Categories renamed successfully', 'success');
        fetchRequirements(); // refresh UI
      } else {
        showAlert('Rename failed', 'error');
      }
    } catch (error) {
      showAlert('Error renaming categories: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };


  const moveCategories = async (groupName, module, oldGroupName) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/move_categories', {
        groupName,      // ✅ fixed key name
        module,
        oldGroupName,
        emailId: userEmail,
        file_name: selectedFile
      });

      if (response.data.success) {
        showAlert('Categories moved successfully', 'success');
        fetchRequirements();
      } else {
        showAlert('Move failed: ' + (response.data.message || 'Unknown error'), 'error');
      }
    } catch (error) {
      showAlert('Error moving categories: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };


  // Clone categories
  const cloneCategories = async (module, oldGroupName, groupName) => {
    try {
      setProcessing(true);

      const response = await axios.post('http://localhost:5000/clone_categories', {
        module,
        oldGroupName,
        groupName,
        emailId: userEmail,       // match backend key
        file_name: selectedFile   // also match backend key
      });

      if (response.data.success) {
        showAlert('Categories cloned successfully', 'success');
        fetchRequirements(); // refresh
      } else {
        showAlert('Failed to clone categories', 'error');
      }
    } catch (error) {
      showAlert('Error cloning categories: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };


  // Upload requirement
  const uploadRequirement = async (file, category, module) => {
    try {
      setProcessing(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', category);
      formData.append('module', module);
      formData.append('filename', selectedFile);
      formData.append('emailid', userEmail);
      formData.append("project_name", projectName); 

      // After creating formData
      for (let pair of formData.entries()) {
        console.log(pair[0]+ ':', pair[1]);
      }

      const response = await axios.post('/upload_requirement', formData);
      if (response.data.success) {
        showAlert('Requirement uploaded successfully', 'success');
        fetchRequirements();
        setShowUploadModal(false);
      }
    } catch (error) {
      showAlert('Error uploading requirement: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Upload all requirements
  const uploadAllRequirement = async (file) => {
    try {
      // Check if a file is selected
      if (!selectedFile) {
        showAlert('Please select a file first before uploading requirements', 'error');
        return;
      }

      setProcessing(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('file_name', selectedFile);
      formData.append('email_id', userEmail);

      const response = await axios.post('http://localhost:5000/upload_Allrequirement', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        showAlert('All requirements uploaded successfully', 'success');
        fetchRequirements();
      } else {
        showAlert(response.data.error || 'Upload failed', 'error');
      }
    } catch (error) {
      showAlert('Error uploading all requirements: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };



 



  // Update status requirement
  const updateStatusRequirement = async (reqtext, status, reid) => {
    try {
      setProcessing(true);

      const response = await axios.post('http://localhost:5000/update_status_requirment', {
        reqtext,
        status,
        reid,
        emailId: userEmail,       // match backend key
        file_name: selectedFile 
      });

      // Check for status code or message instead
      if (response.status === 200 && response.data.message === 'Status updated successfully') {
        showAlert('Status updated successfully', 'success');
        fetchRequirements();
      } else {
        showAlert('Failed to update status', 'warning');
      }

    } catch (error) {
      showAlert('Error updating status: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Generate requirements
  const generateRequirements = async () => {
    try {
      setProcessing(true);
      setDisplayMode('chat');

      const inputText = "You are a system engineering processes expert.. You have been Please provided with high level minimum 25 number of requirement at time";

      const response = await axios.post('http://localhost:5000/systemengineering', {
        question: inputText,  // ✅ Correct key expected by Flask
        email: userEmail,
        organization_name: userOrganization,
        type_application: 'SystemEnginer',
        department: userDepartment,
        filename: selectedFile,
        project_name: projectName  
      });

      if (response.data) {
        setDisplayRequirements([{ type: 'generated', content: response.data }]);
      }
    } catch (error) {
      showAlert('Error generating requirements: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };
  
 const contextgenratedrequirment  = async (inputText) => {
    try {
      setProcessing(true);
      setDisplayMode('chat');


      const response = await axios.post('http://localhost:5000/systemengineering', {
        question: inputText,  // ✅ Correct key expected by Flask
        email: userEmail,
        organization_name: userOrganization,
        type_application: 'SystemEnginer',
        department: userDepartment,
        filename: selectedFile
      });

      if (response.data) {
        setDisplayRequirements([{ type: 'generated', content: response.data }]);
      }
    } catch (error) {
      showAlert('Error generating requirements: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };



  // Generate testcase
  const generateTestcase = async (reqText, reqId, groupName, module) => {
    try {
      setProcessing(true);
      setDisplayMode('chat');
      const inputText = `Please draft 10 test cases for the following requirement: ${reqText}`;
      
      const response = await axios.post('http://localhost:5000/systemengineeringtestcase', {
        context: reqText,
        req_id: reqId,
        groupname: groupName,
        mod: module,
        question: reqText,  // ✅ Correct key expected by Flask
        email: userEmail,
        organization_name: userOrganization,
        type_application: 'SystemEnginer',
        department: userDepartment,
        filename: selectedFile
      });
      
      if (response.data) {
        setDisplayTestcases([{ type: 'generated', content: response.data }]);
      }
    } catch (error) {
      showAlert('Error generating testcase: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Generate MATLAB code
  const generateMatlabCode = async (reqText) => {
    try {
      setProcessing(true);
      setDisplayMode('chat');
      const inputText = "write MATLAB code for. Also mention title";
      
      const response = await axios.post('http://localhost:5000/SytemEnginerringmatlabcode', {
        // input_text: inputText,
        context: reqText,  // ✅ Correct key expected by Flask
        email: userEmail,
        organization_name: userOrganization,
        type_application: 'SystemEnginer',
        department: userDepartment,
        filename: selectedFile
      });

      if (response.data) {
        setDisplayRequirements([{ type: 'generated', content: response.data, reqText: reqText }]);
      }
    } catch (error) {
      showAlert('Error generating MATLAB code: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Prepare chart data for requirements by module and category
  const prepareRequirementChartData = () => {
    const moduleData = {};
    const categoryData = {};
    const statusData = {};
    
    // Organize data by module and category
    requirements.forEach(req => {
      // Module count
      if (moduleData[req.module]) {
        moduleData[req.module]++;
      } else {
        moduleData[req.module] = 1;
      }
      
      // Category count
      const categoryKey = `${req.module} - ${req.group_name}`;
      if (categoryData[categoryKey]) {
        categoryData[categoryKey]++;
      } else {
        categoryData[categoryKey] = 1;
      }
      
      // Status count
      if (statusData[req.status]) {
        statusData[req.status]++;
      } else {
        statusData[req.status] = 1;
      }
    });
    
    return { moduleData, categoryData, statusData };
  };

  // Prepare chart data for testcases by module and category
  const prepareTestcaseChartData = () => {
    const moduleData = {};
    const categoryData = {};
    
    // Organize data by module and category
    testcases.forEach(testcase => {
      // Module count
      if (moduleData[testcase.module]) {
        moduleData[testcase.module]++;
      } else {
        moduleData[testcase.module] = 1;
      }
      
      // Category count
      const categoryKey = `${testcase.module} - ${testcase.group_name}`;
      if (categoryData[categoryKey]) {
        categoryData[categoryKey]++;
      } else {
        categoryData[categoryKey] = 1;
      }
    });
    
    return { moduleData, categoryData };
  };

  // Generate chart configurations for requirements
  const getRequirementChartConfigs = () => {
    const { moduleData, categoryData, statusData } = prepareRequirementChartData();
    
    // Colors for charts
    const moduleColors = [
      '#4facfe', '#00f2fe', '#667eea', '#764ba2', 
      '#43e97b', '#38f9d7', '#fa709a', '#fee140',
      '#a8edea', '#fed6e3', '#ff9a9e', '#fecfef'
    ];
    
    const categoryColors = [
      '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', 
      '#feca57', '#ff9ff3', '#54a0ff', '#5f27cd',
      '#00d2d3', '#ff9f43', '#10ac84', '#ee5a6f'
    ];

    // Module Distribution Bar Chart
    const moduleBarConfig = {
      labels: Object.keys(moduleData),
      datasets: [{
        label: 'Requirements per Module',
        data: Object.values(moduleData),
        backgroundColor: moduleColors.slice(0, Object.keys(moduleData).length),
        borderColor: moduleColors.slice(0, Object.keys(moduleData).length).map(color => color + 'dd'),
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      }]
    };

    // Category Distribution Bar Chart
    const categoryBarConfig = {
      labels: Object.keys(categoryData).map(key => key.length > 20 ? key.substring(0, 20) + '...' : key),
      datasets: [{
        label: 'Requirements per Category',
        data: Object.values(categoryData),
        backgroundColor: categoryColors.slice(0, Object.keys(categoryData).length),
        borderColor: categoryColors.slice(0, Object.keys(categoryData).length).map(color => color + 'dd'),
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      }]
    };

    // Status Distribution Pie Chart
    const statusPieConfig = {
      labels: Object.keys(statusData),
      datasets: [{
        label: 'Requirements by Status',
        data: Object.values(statusData),
        backgroundColor: [
          '#28a745', '#ffc107', '#dc3545', '#6c757d', 
          '#17a2b8', '#6f42c1', '#fd7e14', '#20c997'
        ],
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverBorderWidth: 5,
      }]
    };

    return { moduleBarConfig, categoryBarConfig, statusPieConfig };
  };

  // Generate chart configurations for testcases
  const getTestcaseChartConfigs = () => {
    const { moduleData, categoryData } = prepareTestcaseChartData();
    
    // Colors for charts
    const moduleColors = [
      '#667eea', '#764ba2', '#4facfe', '#00f2fe',
      '#fa709a', '#fee140', '#43e97b', '#38f9d7',
      '#ff9a9e', '#fecfef', '#a8edea', '#fed6e3'
    ];
    
    const categoryColors = [
      '#54a0ff', '#5f27cd', '#ff6b6b', '#4ecdc4',
      '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3',
      '#00d2d3', '#ff9f43', '#10ac84', '#ee5a6f'
    ];

    // Module Distribution Doughnut Chart
    const moduleDoughnutConfig = {
      labels: Object.keys(moduleData),
      datasets: [{
        label: 'Testcases per Module',
        data: Object.values(moduleData),
        backgroundColor: moduleColors.slice(0, Object.keys(moduleData).length),
        borderColor: '#ffffff',
        borderWidth: 3,
        cutout: '60%',
        hoverBorderWidth: 5,
      }]
    };

    // Category Distribution Bar Chart
    const categoryBarConfig = {
      labels: Object.keys(categoryData).map(key => key.length > 20 ? key.substring(0, 20) + '...' : key),
      datasets: [{
        label: 'Testcases per Category',
        data: Object.values(categoryData),
        backgroundColor: categoryColors.slice(0, Object.keys(categoryData).length),
        borderColor: categoryColors.slice(0, Object.keys(categoryData).length).map(color => color + 'dd'),
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      }]
    };

    return { moduleDoughnutConfig, categoryBarConfig };
  };

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    animation: {
      duration: 1000,
      easing: 'easeInOutQuart',
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          padding: 20,
          usePointStyle: true,
          font: {
            size: 12,
            weight: '600'
          }
        }
      },
      title: {
        display: true,
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: 20
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: '#4facfe',
        borderWidth: 1,
        cornerRadius: 8,
        padding: 12,
        displayColors: true,
        callbacks: {
          label: function(context) {
            return `${context.dataset.label}: ${context.parsed.y} items`;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)'
        },
        ticks: {
          font: {
            size: 11
          },
          stepSize: 1
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          font: {
            size: 11
          },
          maxRotation: 45
        }
      }
    },
    onClick: (event, elements) => {
      if (elements.length > 0) {
        const elementIndex = elements[0].index;
        const datasetIndex = elements[0].datasetIndex;
        const chart = elements[0].chart;
        const label = chart.data.labels[elementIndex];
        
        showAlert(`Clicked on: ${label}`, 'info');
        
        // Filter data based on clicked element
        if (currentView === 'requirement') {
          if (label.includes(' - ')) {
            // Category clicked
            const [module, category] = label.split(' - ');
            const filtered = requirements.filter(req => 
              req.module === module && req.group_name === category
            );
            setDisplayRequirements(filtered);
            setDisplayMode('table');
            showAlert(`Showing ${filtered.length} requirements from ${category}`, 'success');
          } else {
            // Module clicked
            const filtered = requirements.filter(req => req.module === label);
            setDisplayRequirements(filtered);
            setDisplayMode('table');
            showAlert(`Showing ${filtered.length} requirements from ${label}`, 'success');
          }
        } else {
          // Testcase view
          if (label.includes(' - ')) {
            // Category clicked
            const [module, category] = label.split(' - ');
            const filtered = testcases.filter(testcase => 
              testcase.module === module && testcase.group_name === category
            );
            setDisplayTestcases(filtered);
            setDisplayMode('table');
            showAlert(`Showing ${filtered.length} testcases from ${category}`, 'success');
          } else {
            // Module clicked
            const filtered = testcases.filter(testcase => testcase.module === label);
            setDisplayTestcases(filtered);
            setDisplayMode('table');
            showAlert(`Showing ${filtered.length} testcases from ${label}`, 'success');
          }
        }
      }
    },
    onHover: (event, elements) => {
      event.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
    }
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'point',
    },
    animation: {
      animateRotate: true,
      animateScale: true,
      duration: 1200,
      easing: 'easeOutBounce',
    },
    plugins: {
      legend: {
        position: 'right',
        labels: {
          padding: 15,
          usePointStyle: true,
          font: {
            size: 12,
            weight: '600'
          }
        }
      },
      title: {
        display: true,
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: 20
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: '#4facfe',
        borderWidth: 1,
        cornerRadius: 8,
        padding: 12,
        callbacks: {
          label: function(context) {
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((context.parsed / total) * 100).toFixed(1);
            return `${context.label}: ${context.parsed} (${percentage}%)`;
          }
        }
      }
    },
    onClick: (event, elements) => {
      if (elements.length > 0) {
        const elementIndex = elements[0].index;
        const chart = elements[0].chart;
        const label = chart.data.labels[elementIndex];
        
        showAlert(`Clicked on: ${label}`, 'info');
        
        // Filter requirements by status
        if (currentView === 'requirement') {
          const filtered = requirements.filter(req => req.status === label);
          setDisplayRequirements(filtered);
          setDisplayMode('table');
          showAlert(`Showing ${filtered.length} requirements with status: ${label}`, 'success');
        }
      }
    },
    onHover: (event, elements) => {
      event.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
    }
  };

  // Show requirement graph
  const showGraph = () => {
    try {
      setProcessing(true);
      setDisplayMode('graph');
      
      // Prepare chart data from existing requirements
      const chartData = prepareRequirementChartData();
      showAlert('Requirement graphs generated successfully', 'success');
    } catch (error) {
      showAlert('Error loading requirement graph: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Show testcase graph
  const showTestcaseGraph = () => {
    try {
      setProcessing(true);
      setDisplayMode('graph');
      
      // Prepare chart data from existing testcases
      const chartData = prepareTestcaseChartData();
      showAlert('Testcase graphs generated successfully', 'success');
    } catch (error) {
      showAlert('Error loading testcase graph: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Enhanced search requirements with case-insensitive filtering
  const searchRequirements = () => {
    if (!searchQuery.trim()) {
      setDisplayRequirements(requirements);
      return;
    }
    
    const query = searchQuery.toLowerCase();
    const filtered = requirements.filter(requirement => 
      (requirement.req_id && requirement.req_id.toLowerCase().includes(query)) ||
      (requirement.req_text && requirement.req_text.toLowerCase().includes(query)) ||
      (requirement.group_name && requirement.group_name.toLowerCase().includes(query)) ||
      (requirement.req_type && requirement.req_type.toLowerCase().includes(query)) ||
      (requirement.module && requirement.module.toLowerCase().includes(query)) ||
      (requirement.status && requirement.status.toLowerCase().includes(query))
    );
    
    setDisplayRequirements(filtered);
    
    // Show search results count
    if (filtered.length > 0) {
      showAlert(`Found ${filtered.length} requirement(s) matching "${searchQuery}"`, 'success');
    } else {
      showAlert(`No requirements found matching "${searchQuery}"`, 'error');
    }
  };

  // Enhanced search testcases with case-insensitive filtering
  const searchTestcases = () => {
    if (!searchQuery.trim()) {
      setDisplayTestcases(testcases);
      return;
    }
    
    const query = searchQuery.toLowerCase();
    const filtered = testcases.filter(testcase => 
      (testcase.testcase_id && testcase.testcase_id.toLowerCase().includes(query)) ||
      (testcase.module && testcase.module.toLowerCase().includes(query)) ||
      (testcase.group_name && testcase.group_name.toLowerCase().includes(query)) ||
      (testcase.tittel && testcase.tittel.toLowerCase().includes(query)) ||
      (testcase.objective && testcase.objective.toLowerCase().includes(query)) ||
      (testcase.precondition && testcase.precondition.toLowerCase().includes(query)) ||
      (testcase.test_step && testcase.test_step.toLowerCase().includes(query)) ||
      (testcase.expected_result && testcase.expected_result.toLowerCase().includes(query)) ||
      (testcase.actual_result && testcase.actual_result.toLowerCase().includes(query))
    );
    
    setDisplayTestcases(filtered);
    
    // Show search results count
    if (filtered.length > 0) {
      showAlert(`Found ${filtered.length} testcase(s) matching "${searchQuery}"`, 'success');
    } else {
      showAlert(`No testcases found matching "${searchQuery}"`, 'error');
    }
  };

  // Enhanced search usecases with case-insensitive filtering
  const searchUsecases = () => {
    if (!searchQuery.trim()) {
      setDisplayUsecases(usecases);
      return;
    }
    
    const query = searchQuery.toLowerCase();
    const filtered = usecases.filter(usecase => 
      (usecase.usecase_id && usecase.usecase_id.toLowerCase().includes(query)) ||
      (usecase.usecase_name && usecase.usecase_name.toLowerCase().includes(query)) ||
      (usecase.actor && usecase.actor.toLowerCase().includes(query)) ||
      (usecase.module && usecase.module.toLowerCase().includes(query)) ||
      (usecase.category && usecase.category.toLowerCase().includes(query)) ||
      (usecase.status && usecase.status.toLowerCase().includes(query))
    );
    
    setDisplayUsecases(filtered);
    
    // Show search results count
    if (filtered.length > 0) {
      showAlert(`Found ${filtered.length} use case(s) matching "${searchQuery}"`, 'success');
    } else {
      showAlert(`No use cases found matching "${searchQuery}"`, 'error');
    }
  };

  // Real-time search handler with case-insensitive filtering
  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    // Real-time search with debouncing
    if (query.trim()) {
      setTimeout(() => {
        if (currentView === 'usecase') {
          searchUsecases();
        } else if (currentView === 'requirement') {
          searchRequirements();
        } else {
          searchTestcases();
        }
      }, 300);
    } else {
      // Clear search and show all items
      if (currentView === 'usecase') {
        setDisplayUsecases(usecases);
      } else if (currentView === 'requirement') {
        setDisplayRequirements(requirements);
      } else {
        setDisplayTestcases(testcases);
      }
    }
  };

  // Clear search function
  const clearSearch = () => {
    setSearchQuery('');
    if (currentView === 'usecase') {
      setDisplayUsecases(usecases);
    } else if (currentView === 'requirement') {
      setDisplayRequirements(requirements);
    } else {
      setDisplayTestcases(testcases);
    }
    showAlert('Search cleared', 'info');
  };

  const uploadOrgFile = async (file) => {
    try {
      setProcessing(true);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('email', userEmail);  // Use userEmail state instead of localStorage
      formData.append('type_application', 'SystemEnginer');

      for (let [key, value] of formData.entries()) {
        console.log(`${key}:`, value);
      }

      const response = await axios.post('http://localhost:5000/organization/upload', formData);

      if (response.status === 200) {
        showAlert('Organization file uploaded successfully', 'success');
        fetchFiles(); // Refresh list
      } else {
        showAlert('Upload failed: ' + response.data.message, 'error');
      }

    } catch (error) {
      showAlert('Error uploading organization file: ' + (error.response?.data?.error || error.message), 'error');
    } finally {
      setProcessing(false);
    }
  };


  // Delete organization file
  const deleteOrgFile = async (filename) => {
    const confirmMessage = `Are you sure you want to delete "${filename}"?\n\nThis action will permanently remove the file and all associated data. This action cannot be undone.`;
    if (window.confirm(confirmMessage)) {
      try {
        setDeletingFile(filename);
        setProcessing(true);
        const response = await axios.post('http://localhost:5000/delete_orgofile', {
          filename: filename,
          email: userEmail,
          organization_name: userOrganization,
          type_application: 'SystemEnginer',
          department: userDepartment
        });
        if (response.data.message) {
          showAlert('Organization file deleted successfully', 'success');
          fetchFiles();
          // Close dropdown after successful deletion
          setShowFileDropdown(false);
          // If the deleted file was selected, clear the selection
          if (selectedFile === filename) {
            setSelectedFile('');
            setUserInfo(prev => ({ ...prev, filename: '' }));
            localStorage.removeItem('selectedFile');
          }
        } else {
          showAlert('Error deleting organization file', 'error');
        }
      } catch (error) {
        showAlert('Error deleting organization file: ' + (error.response?.data?.error || error.message), 'error');
      } finally {
        setProcessing(false);
        setDeletingFile('');
      }
    }
  };

  // Testcase APIs
  const addTestcase = async (data) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/add_testcase', {
        ...data,
        emailId: userEmail,       // match backend key
        file_name: selectedFile ,
        project_name: projectName 
      });
      if (response.data.success) {
        showAlert('Testcase added successfully', 'success');
        fetchTestcases();
      }
    } catch (error) {
      showAlert('Error adding testcase: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const updateTestcase = async (data) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/update_testcase', {
        ...data,
        emailId: userEmail,       // match backend key
        file_name: selectedFile,
        project_name: projectName  
      });
      if (response.data.success) {
        showAlert('Testcase updated successfully', 'success');
        fetchTestcases();
      }
    } catch (error) {
      showAlert('Error updating testcase: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const deleteTestcase = async (tittel, group_name) => {
    if (window.confirm(`Are you sure you want to delete ${tittel}?`)) {
      try {
        setProcessing(true);
        const response = await axios.post('http://localhost:5000/delete_testcase', {
          tittel: tittel,
          group_name: group_name,
          emailId: userEmail,       // match backend key
          file_name: selectedFile ,
          project_name: projectName 
        });
        if (response.data.success) {
          showAlert('Testcase deleted successfully', 'success');
          fetchTestcases();
        }
      } catch (error) {
        showAlert('Error deleting testcase: ' + error.message, 'error');
      } finally {
        setProcessing(false);
      }
    }
  };

  const cloneTestcase = async (testcase_id, tittel, gropName) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/clone_testcase', {
        testcase_id: testcase_id,
        tittel: tittel,
        gropName: gropName,
        emailId: userEmail,       // match backend key
        file_name: selectedFile , 
        project_name: projectName
      });
      if (response.data.success) {
        showAlert('Testcase cloned successfully', 'success');
        fetchTestcases();
      }
    } catch (error) {
      showAlert('Error cloning testcase: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const moveTestcase = async (testcase_id, tittel, gropName) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/move_testcase', {
        testcase_id: testcase_id,
        tittel: tittel,
        gropName: gropName,
        emailId: userEmail,       // match backend key
        file_name: selectedFile ,
        project_name: projectName
      });
      if (response.data.success) {
        showAlert('Testcase moved successfully', 'success');
        fetchTestcases();
      }
    } catch (error) {
      showAlert('Error moving testcase: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const uploadTestcase = async (file) => {
    try {
      setProcessing(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('filename', userInfo.filename);
      formData.append('emailid', userInfo.email);

      const response = await axios.post('http://localhost:5000/upload_testcase', formData);
      if (response.data.success) {
        showAlert('Testcase uploaded successfully', 'success');
        fetchTestcases();
      }
    } catch (error) {
      showAlert('Error uploading testcase: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const downloadTestcase = async () => {
    try {
      setProcessing(true);
      const response = await axios.get('http://localhost:5000/download_testcase', {
        params: getApiParams(),
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'testcase.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      showAlert('Testcase downloaded successfully', 'success');
    } catch (error) {
      showAlert('Error downloading testcase: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const cloneCategoriesTestcase = async (module, oldGroupName, groupName) => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/clone_categories_testcase', {
        module: module,
        oldGroupName: oldGroupName,
        groupName: groupName,
        emailId: userEmail,       // match backend key
        file_name: selectedFile 
      });
      if (response.data.success) {
        showAlert('Testcase categories cloned successfully', 'success');
        fetchTestcases();
      }
    } catch (error) {
      showAlert('Error cloning testcase categories: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const deleteTestcaseCategories = async (group_name, module) => {
    if (window.confirm(`Are you sure you want to delete ${group_name} from ${module}?`)) {
      try {
        setProcessing(true);
        const response = await axios.post('http://localhost:5000/delete_testcase_categories', {
          group_name: group_name,
          module: module,
          emailId: userEmail,       // match backend key
        file_name: selectedFile 
        });
        if (response.data.success) {
          showAlert('Testcase categories deleted successfully', 'success');
          fetchTestcases();
        }
      } catch (error) {
        showAlert('Error deleting testcase categories: ' + error.message, 'error');
      } finally {
        setProcessing(false);
      }
    }
  };

  const uploadTestcaseCategories = async (file, category, module) => {
    try {
      setProcessing(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', category);
      formData.append('module', module);
      formData.append('filename', userInfo.filename);
      formData.append('emailid', userInfo.email);

      const response = await axios.post('http://localhost:5000/upload_testcase_categories', formData);
      if (response.data.success) {
        showAlert('Testcase categories uploaded successfully', 'success');
        fetchTestcases();
      }
    } catch (error) {
      showAlert('Error uploading testcase categories: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const selectFile = async (fileName) => {
    try {
      setProcessing(true);
      
      const response = await axios.post('http://localhost:5000/selectdocument', {
        organization_name: userOrganization,
        department: userDepartment,
        type_application: 'SystemEnginer',
        filename: fileName  // ✅ Must match Flask's expected key
      });

      if (response.data.document) {
        setSelectedFile(fileName);
        setUserInfo(prev => ({ ...prev, filename: fileName }));
        localStorage.setItem('selectedFile', fileName);
        showAlert('File selected: ' + fileName, 'success');
        fetchRequirements();
        fetchTestcases();
      } else {
        showAlert('File not found', 'error');
      }

    } catch (error) {
      showAlert('Error selecting file: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const fetchRequirements = async () => {
    try {
      setProcessing(true);

      const response = await axios.post('http://localhost:5000/show_requirement', {
        filename: selectedFile,       
        email: userEmail,
        project_name: projectName  
      });

      if (response.data.requirements) {
        setRequirements(response.data.requirements);
        setDisplayRequirements(response.data.requirements); // Initialize displayRequirements
        setRequirementCount(response.data.requirements.length);

        const distinctModules = [...new Set(response.data.requirements.map(item => item.module))];
        setModules(distinctModules);
      } else {
        // Add sample requirements for testing
        const sampleRequirements = [
          {
            req_id: 'REQ-FUNC-FUNC-FUNC-FUNC-001',
            req_text: 'System shall provide enhanced vehicle security features.',
            group_name: 'Security',
            req_type: 'Functional',
            module: 'Anti-Theft Alarm System',
            status: 'Reject'
          },
          {
            req_id: 'REQ-FUNC-FUNC-FUNC-FUNC-002',
            req_text: 'System shall offer potential insurance premium discounts.',
            group_name: 'Security',
            req_type: 'Functional',
            module: 'Anti-Theft Alarm System',
            status: 'Draft'
          },
          {
            req_id: 'REQ-FUNC-FUNC-FUNC-FUNC-003',
            req_text: 'System shall provide audible alert using horn if theft is detected.',
            group_name: 'Security',
            req_type: 'Functional',
            module: 'Anti-Theft Alarm System',
            status: 'Approved'
          }
        ];
        setRequirements(sampleRequirements);
        setDisplayRequirements(sampleRequirements);
        setRequirementCount(sampleRequirements.length);
        setModules(['Anti-Theft Alarm System']);
      }
    } catch (error) {
      showAlert('Error fetching requirements: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };


  const fetchTestcases = async () => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/show_testcase', {
        file_name: selectedFile,       
        emailId: userEmail   ,
        project_name: projectName       
      }); 

      if (response.data.testcases) {
        setTestcases(response.data.testcases);
        setDisplayTestcases(response.data.testcases);
      } else {
        // Add sample testcases for testing
        const sampleTestcases = [
          {
            testcase_id: 'TC-001',
            tittel: 'Test enhanced vehicle security features',
            module: 'Anti-Theft Alarm System',
            group_name: 'Security',
            objective: 'Verify that enhanced security features are working',
            test_step: 'Activate security system and attempt unauthorized access',
            expected_result: 'Alarm should trigger immediately',
            actual_result: 'Alarm triggered as expected'
          },
          {
            testcase_id: 'TC-002',
            tittel: 'Test insurance premium discount functionality',
            module: 'Anti-Theft Alarm System',
            group_name: 'Security',
            objective: 'Verify insurance discount calculation',
            test_step: 'Check discount calculation based on security features',
            expected_result: 'Correct discount should be applied',
            actual_result: 'Discount applied correctly'
          }
        ];
        setTestcases(sampleTestcases);
        setDisplayTestcases(sampleTestcases);
      }
    } catch (error) {
      showAlert('Error fetching testcases: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Fetch Use Cases
  const fetchUsecases = async () => {
    try {
      setProcessing(true);
      // For now, we'll create sample use case data based on the image
      // In a real implementation, this would fetch from an API
      const sampleUsecases = [
        {
          usecase_id: 'UC_ALM03_1.1',
          usecase_name: 'As a Vehicle Owner or authorized user, I can view whether the vehicle alarm is enabled or not',
          actor: 'Vehicle Owner, Vehicle Authorized User, CEER Mobile App, Smart Watch',
          preconditions: [
            'Vehicle Owner or authorized user must have been granted access to the vehicle.',
            'Actor must have successfully authenticated to the CEER mobile app.',
            'Vehicle can be locked or unlocked, in-use or parked.'
          ],
          normal_flow: [
            'Using the Mobile App or Smart Watch, the actor can view the Alarm status.',
            'The Alarm (security) UI will show whether the Alarm is currently Enabled or Disabled.',
            'If the vehicle is in use, the C-App will indicate whether the Alarm will Enable/Arm upon locking the vehicle.',
            'The Alarm (security) UI will show the more recent trigger events with timestamp.',
            'If the Alarm is currently triggered (a recent detection), the actor can see that an alarm has been triggered (with appropriate messages on how to view the camera footage or how to silence the alarm).',
            'For clarity, if the Alarm is Enabled, it will Arm once the vehicle is locked. If Disabled, nothing will happen upon locking the vehicle.'
          ],
          post_conditions: [
            'The vehicle is ready for normal Alarm flow.'
          ],
          exception_flow: [
            'If the command fails to execute for any reason, the failing component should return a useful error message. The calling client (mobile app) should be able to decide on the final error message presentation to the user.',
            'If the vehicle is in a sleep state, then the command should first wake up the vehicle to perform the command. The actor should be presented with an option to cancel the action or continue waking up the vehicle.',
            'If the vehicle is unreachable, the calling client must be notified with an accurate message indicating that the vehicle is not reachable and what would be possible causes.',
            'If the vehicle is unlocked, any doors, windows are open or trunk is open, it is logical that the Alarm status is unavailable. The C-App UI must indicate that to the user.'
          ],
          module: 'Alarm System',
          category: 'Security',
          status: 'Draft'
        },
        {
          usecase_id: 'UC_ALM03_1.2',
          usecase_name: 'As a Vehicle Owner, I can disable the alarm system when needed',
          actor: 'Vehicle Owner, Vehicle Authorized User',
          preconditions: [
            'Vehicle Owner must have been granted access to the vehicle.',
            'Actor must have successfully authenticated to the CEER mobile app.'
          ],
          normal_flow: [
            'Using the Mobile App, the actor can disable the alarm system.',
            'The system will confirm the alarm has been disabled.'
          ],
          post_conditions: [
            'The alarm system is disabled and will not trigger.'
          ],
          exception_flow: [
            'If the vehicle is currently being stolen, the alarm cannot be disabled.'
          ],
          module: 'Alarm System',
          category: 'Security',
          status: 'Reject'
        }
      ];
      
      setUsecases(sampleUsecases);
      setDisplayUsecases(sampleUsecases);
    } catch (error) {
      showAlert('Error fetching use cases: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };



  const countRequirements = async () => {
    try {
      const response = await axios.post('/show_requirement', {
        filename: selectedFile,       
        email: userEmail,
      });
      if (response.data.requirements) {
        setRequirementCount(response.data.requirements.length);
      }
    } catch (error) {
      console.error('Error counting requirements:', error);
    }
  };

  // Traceability Matrix
  const generateTraceabilityMatrix = async () => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/generate_traceability_matrix', {
        filename: selectedFile,
        email: userEmail
      });
      if (response.data.success) {
        showAlert('Traceability matrix generated successfully', 'success');
        setShowTraceabilityModal(true);
      }
    } catch (error) {
      showAlert('Error generating traceability matrix: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Download Traceability Matrix
  const downloadTraceabilityMatrix = async () => {
    try {
      setProcessing(true);
      const response = await axios.get('http://localhost:5000/download_traceability_matrix', {
        params: {
          filename: selectedFile,
          email: userEmail
        },
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'traceability_matrix.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      showAlert('Traceability matrix downloaded successfully', 'success');
    } catch (error) {
      showAlert('Error downloading traceability matrix: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };


  // Download Requirement Dump
  const downloadRequirementDump = async () => {
    try {
      setProcessing(true);
      const response = await axios.get('http://localhost:5000/download_requirement_dump', {
        params: {
          filename: selectedFile,
          email: userEmail
        },
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'requirement_dump.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      showAlert('Requirement dump downloaded successfully', 'success');
    } catch (error) {
      showAlert('Error downloading requirement dump: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Testcase Dump by Categories
  const generateTestcaseDump = async () => {
    try {
      setProcessing(true);
      const response = await axios.post('http://localhost:5000/generate_testcase_dump', {
        filename: selectedFile,
        email: userEmail
      });
      if (response.data.success) {
        showAlert('Testcase dump generated successfully', 'success');
        setShowTestcaseDumpModal(true);
      }
    } catch (error) {
      showAlert('Error generating testcase dump: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Download Testcase Dump
  const downloadTestcaseDump = async () => {
    try {
      setProcessing(true);
      const response = await axios.get('http://localhost:5000/download_testcase_dump', {
        params: {
          filename: selectedFile,
          email: userEmail
        },
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      let xsel =selectedFile.replace(/\.[^/.]+$/, '');
      link.setAttribute('download', `${xsel}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      showAlert('Testcase dump downloaded successfully', 'success');
    } catch (error) {
      showAlert('Error downloading testcase dump: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Handle dump options selection
  const handleDumpOptionsClick = (type) => {
    setDumpType(type);
    setShowDumpOptionsModal(true);
  };

  const handleDumpOptionSelect = (option) => {
    setSelectedDumpOption(option);
    setShowDumpOptionsModal(false);
    
    if (option === 'all') {
      // For "Dump All", go directly to format selection
      setShowDumpFormatModal(true);
    } else {
      // For "Dump by Categories", show category selection first
      setShowCategorySelectionModal(true);
    }
  };

  const handleCategorySelect = (category, module) => {
    setSelectedCategory(category);
    setSelectedModule(module);
    setShowCategorySelectionModal(false);
    setShowDumpFormatModal(true);
  };

  // Direct download without API
  const handleFinalDownload = (format) => {
    try {
      let filename1 = selectedFile
      const baseName = filename1.replace(/\.[^/.]+$/, '');
      setProcessing(true);
      setShowDumpFormatModal(false);
      
      let dataToDownload = [];
      let filename = '';
      
      // Filter data based on selection
      if (dumpType === 'requirement') {
        if (selectedDumpOption === 'all') {
          dataToDownload = requirements;
          filename = format === 'excel' ? `${baseName}.xlsx` : `${baseName}.docx`;
        } else {
          // Filter by specific category
          dataToDownload = requirements.filter(req => 
            req.module === selectedModule && req.group_name === selectedCategory
          );
          filename = format === 'excel' ? `${selectedCategory}_requirements.xlsx` : `${selectedCategory}_requirements.docx`;
        }
      } else {
        if (selectedDumpOption === 'all') {
          dataToDownload = testcases;
                      filename = format === 'excel' ? `${baseName}.xlsx` : `${baseName}.pdf`;
        } else {
          // Filter by specific category
          dataToDownload = testcases.filter(testcase => 
            testcase.module === selectedModule && testcase.group_name === selectedCategory
          );
          filename = format === 'excel' ? `${selectedCategory}_testcases.xlsx` : `${selectedCategory}_testcases.pdf`;
        }
      }

      // Generate and download file
      if (format === 'excel') {
        downloadAsExcel(dataToDownload, filename, dumpType);
      } else if (format === 'pdf') {
        downloadAsPdf(dataToDownload, filename, dumpType);
      } else {
        downloadAsWord(dataToDownload, filename, dumpType);
      }
      
      const categoryInfo = selectedDumpOption === 'categories' ? ` (${selectedCategory})` : '';
      const formatInfo = format === 'pdf' ? 'PDF format - Check your browser for print dialog' : `${format} format`;
      showAlert(`${dumpType} dump${categoryInfo} downloaded successfully in ${formatInfo}`, 'success');
    } catch (error) {
      showAlert(`Error downloading ${dumpType} dump: ` + error.message, 'error');
    } finally {
      setProcessing(false);
      setDumpType('');
      setSelectedDumpOption('');
      setSelectedCategory('');
      setSelectedModule('');
    }
  };

  // Download as Excel function (actual .xlsx format)
  const downloadAsExcel = (data, filename, type) => {
    // Create XML content for Excel file
    let xmlContent = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" xmlns:html="http://www.w3.org/TR/REC-html40">
<DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
<Title>${type === 'requirement' ? 'Requirements' : 'Testcases'} Export</Title>
<Created>${new Date().toISOString()}</Created>
</DocumentProperties>
<Worksheet ss:Name="${type === 'requirement' ? 'Requirements' : 'Testcases'}">
<Table>`;

    if (type === 'requirement') {
      // Header row for requirements
      xmlContent += `
<Row>
<Cell><Data ss:Type="String">Requirement ID</Data></Cell>
<Cell><Data ss:Type="String">Requirement Text</Data></Cell>
<Cell><Data ss:Type="String">Group Name</Data></Cell>
<Cell><Data ss:Type="String">Requirement Type</Data></Cell>
<Cell><Data ss:Type="String">Module</Data></Cell>
<Cell><Data ss:Type="String">Status</Data></Cell>
</Row>`;
      
      // Data rows
      data.forEach(req => {
        xmlContent += `
<Row>
<Cell><Data ss:Type="String">${escapeXml(req.req_id || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(req.req_text || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(req.group_name || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(req.req_type || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(req.module || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(req.status || '')}</Data></Cell>
</Row>`;
      });
    } else {
      // Header row for testcases
      xmlContent += `
<Row>
<Cell><Data ss:Type="String">Testcase ID</Data></Cell>
<Cell><Data ss:Type="String">Title</Data></Cell>
<Cell><Data ss:Type="String">Module</Data></Cell>
<Cell><Data ss:Type="String">Group Name</Data></Cell>
<Cell><Data ss:Type="String">Objective</Data></Cell>
<Cell><Data ss:Type="String">Precondition</Data></Cell>
<Cell><Data ss:Type="String">Test Step</Data></Cell>
<Cell><Data ss:Type="String">Expected Result</Data></Cell>
<Cell><Data ss:Type="String">Actual Result</Data></Cell>
</Row>`;
      
      // Data rows
      data.forEach(testcase => {
        xmlContent += `
<Row>
<Cell><Data ss:Type="String">${escapeXml(testcase.testcase_id || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(testcase.tittel || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(testcase.module || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(testcase.group_name || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(testcase.objective || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(testcase.precondition || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(testcase.test_step || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(testcase.expected_result || '')}</Data></Cell>
<Cell><Data ss:Type="String">${escapeXml(testcase.actual_result || '')}</Data></Cell>
</Row>`;
      });
    }

    xmlContent += `
</Table>
</Worksheet>
</Workbook>`;

    // Download as actual Excel file
    const blob = new Blob([xmlContent], { type: 'application/vnd.ms-excel' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  };

  // Helper function to escape XML characters
  const escapeXml = (text) => {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  // Download as Word function
  const downloadAsWord = (data, filename, type) => {
    let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${filename.replace('.docx', '')}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .summary { background-color: #e8f4fd; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
        </style>
      </head>
      <body>
        <h1>${type === 'requirement' ? 'Requirements' : 'Testcases'} Report</h1>
        <div class="summary">
          <p><strong>File:</strong> ${selectedFile}</p>
          <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
          <p><strong>Total Items:</strong> ${data.length}</p>
          ${selectedDumpOption === 'categories' ? `<p><strong>Category:</strong> ${selectedCategory} (${selectedModule})</p>` : ''}
        </div>
        <table>
    `;

    if (type === 'requirement') {
      htmlContent += `
        <thead>
          <tr>
            <th>Requirement ID</th>
            <th>Requirement Text</th>
            <th>Group Name</th>
            <th>Requirement Type</th>
            <th>Module</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
      `;
      
      data.forEach(req => {
        htmlContent += `
          <tr>
            <td>${req.req_id || ''}</td>
            <td>${req.req_text || ''}</td>
            <td>${req.group_name || ''}</td>
            <td>${req.req_type || ''}</td>
            <td>${req.module || ''}</td>
            <td>${req.status || ''}</td>
          </tr>
        `;
      });
    } else {
      htmlContent += `
        <thead>
          <tr>
            <th>Testcase ID</th>
            <th>Title</th>
            <th>Module</th>
            <th>Group Name</th>
            <th>Objective</th>
            <th>Precondition</th>
            <th>Test Step</th>
            <th>Expected Result</th>
            <th>Actual Result</th>
          </tr>
        </thead>
        <tbody>
      `;
      
      data.forEach(testcase => {
        htmlContent += `
          <tr>
            <td>${testcase.testcase_id || ''}</td>
            <td>${testcase.tittel || ''}</td>
            <td>${testcase.module || ''}</td>
            <td>${testcase.group_name || ''}</td>
            <td>${testcase.objective || ''}</td>
            <td>${testcase.precondition || ''}</td>
            <td>${testcase.test_step || ''}</td>
            <td>${testcase.expected_result || ''}</td>
            <td>${testcase.actual_result || ''}</td>
          </tr>
        `;
      });
    }

    htmlContent += `
        </tbody>
      </table>
      </body>
      </html>
    `;

    // Download as HTML (which Word can open)
    const blob = new Blob([htmlContent], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename.replace('.docx', '.doc');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  };

  // Download as PDF function
  const downloadAsPdf = (data, filename, type) => {
    // Create a printable HTML content for PDF
    let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${filename.replace('.pdf', '')}</title>
        <style>
          @media print {
            body { margin: 0; }
            .no-print { display: none; }
          }
          body { 
            font-family: Arial, sans-serif; 
            margin: 20px;
            font-size: 12px;
            line-height: 1.4;
          }
          h1 { 
            color: #2c3e50; 
            border-bottom: 3px solid #3498db; 
            padding-bottom: 10px;
            margin-bottom: 20px;
            font-size: 24px;
          }
          .summary { 
            background-color: #f8f9fa; 
            padding: 15px; 
            border-radius: 5px; 
            margin-bottom: 20px;
            border: 1px solid #dee2e6;
          }
          .summary p { margin: 5px 0; }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 20px;
            font-size: 10px;
          }
          th, td { 
            border: 1px solid #333; 
            padding: 6px 4px; 
            text-align: left;
            word-wrap: break-word;
            max-width: 150px;
          }
          th { 
            background-color: #4a5568; 
            color: white; 
            font-weight: bold;
            text-align: center;
          }
          tr:nth-child(even) { background-color: #f2f2f2; }
          tr:nth-child(odd) { background-color: white; }
          .page-break { page-break-after: always; }
          @page { 
            margin: 1cm;
            @bottom-center {
              content: "Page " counter(page) " of " counter(pages);
            }
          }
        </style>
      </head>
      <body>
        <h1>${type === 'requirement' ? 'Requirements Report' : 'Testcases Report'}</h1>
        <div class="summary">
          <p><strong>File:</strong> ${selectedFile}</p>
          <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
          <p><strong>Total Items:</strong> ${data.length}</p>
          ${selectedDumpOption === 'categories' ? `<p><strong>Category:</strong> ${selectedCategory} (${selectedModule})</p>` : ''}
          <p><strong>Export Format:</strong> PDF Document</p>
        </div>
        <table>
    `;

    if (type === 'requirement') {
      htmlContent += `
        <thead>
          <tr>
            <th style="width: 10%;">Req ID</th>
            <th style="width: 35%;">Requirement Text</th>
            <th style="width: 15%;">Group</th>
            <th style="width: 15%;">Type</th>
            <th style="width: 15%;">Module</th>
            <th style="width: 10%;">Status</th>
          </tr>
        </thead>
        <tbody>
      `;
      
      data.forEach((req, index) => {
        htmlContent += `
          <tr>
            <td>${req.req_id || ''}</td>
            <td>${req.req_text || ''}</td>
            <td>${req.group_name || ''}</td>
            <td>${req.req_type || ''}</td>
            <td>${req.module || ''}</td>
            <td>${req.status || ''}</td>
          </tr>
        `;
      });
    } else {
      htmlContent += `
        <thead>
          <tr>
            <th style="width: 8%;">Test ID</th>
            <th style="width: 12%;">Title</th>
            <th style="width: 10%;">Module</th>
            <th style="width: 10%;">Group</th>
            <th style="width: 15%;">Objective</th>
            <th style="width: 15%;">Precondition</th>
            <th style="width: 15%;">Test Step</th>
            <th style="width: 15%;">Expected Result</th>
          </tr>
        </thead>
        <tbody>
      `;
      
      data.forEach((testcase, index) => {
        htmlContent += `
          <tr>
            <td>${testcase.testcase_id || ''}</td>
            <td>${testcase.tittel || ''}</td>
            <td>${testcase.module || ''}</td>
            <td>${testcase.group_name || ''}</td>
            <td>${testcase.objective || ''}</td>
            <td>${testcase.precondition || ''}</td>
            <td>${testcase.test_step || ''}</td>
            <td>${testcase.expected_result || ''}</td>
          </tr>
        `;
      });
    }

    htmlContent += `
        </tbody>
      </table>
      <div class="no-print" style="margin-top: 30px; text-align: center; padding: 20px; background: #e9ecef; border-radius: 5px;">
        <p><strong>Instructions for PDF:</strong></p>
        <p>Press Ctrl+P (Windows) or Cmd+P (Mac) to print this document as PDF</p>
        <p>Or use your browser's "Save as PDF" option</p>
      </div>
      </body>
      </html>
    `;

    // Open in new window for PDF printing
    const printWindow = window.open('', '_blank');
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    
    // Auto-trigger print dialog after a short delay
    setTimeout(() => {
      printWindow.print();
      // Close the window after printing (user can cancel)
      printWindow.addEventListener('afterprint', () => {
        printWindow.close();
      });
    }, 1000);
  };

  // Enhanced Modal Functions
  const showInputModal = (title, message, inputs, onConfirm, onCancel = null) => {
    setActionModalConfig({
      type: 'input',
      title,
      message,
      inputs,
      onConfirm,
      onCancel,
      confirmText: 'Save',
      cancelText: 'Cancel',
      data: null
    });
    setModalInputs({});
    setShowActionModal(true);
  };

  const showConfirmModal = (title, message, onConfirm, onCancel = null, confirmText = 'Delete', cancelText = 'Cancel') => {
    setActionModalConfig({
      type: 'confirm',
      title,
      message,
      inputs: [],
      onConfirm,
      onCancel,
      confirmText,
      cancelText,
      data: null
    });
    setShowActionModal(true);
  };

  const showFormModal = (title, message, inputs, onConfirm, onCancel = null, data = null) => {
    setActionModalConfig({
      type: 'form',
      title,
      message,
      inputs,
      onConfirm,
      onCancel,
      confirmText: 'Save',
      cancelText: 'Cancel',
      data
    });
    // Pre-fill form with existing data if provided
    if (data) {
      setModalInputs(data);
    } else {
      setModalInputs({});
    }
    setShowActionModal(true);
  };

  const handleModalConfirm = () => {
    if (actionModalConfig.onConfirm) {
      if (actionModalConfig.type === 'confirm') {
        actionModalConfig.onConfirm();
      } else {
        actionModalConfig.onConfirm(modalInputs);
      }
    }
    setShowActionModal(false);
  };

  const handleModalCancel = () => {
    if (actionModalConfig.onCancel) {
      actionModalConfig.onCancel();
    }
    setShowActionModal(false);
  };

  const handleModalInputChange = (key, value) => {
    setModalInputs(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // Utility functions
  const showAlert = (message, type = 'info') => {
    setAlertMsg(message);
    setTimeout(() => setAlertMsg(''), 3000);
  };

  const getCategoriesForModule = (module) => {
    return [...new Set(requirements.filter(item => item.module === module).map(item => item.group_name))];
  };

  const getRequirementsForCategory = (module, category) => {
    return requirements.filter(item => item.module === module && item.group_name === category);
  };

  const showRequirements = (reqs) => {
    setDisplayRequirements(reqs);
    setDisplayMode('table');
  };

  const showTestcases = (testcases) => {
    setDisplayTestcases(testcases);
    setDisplayMode('table');
  };

  const showUsecases = (usecases) => {
    setDisplayUsecases(usecases);
    setDisplayMode('table');
  };

  // Toggle use case details expansion
  const toggleUsecaseDetails = (index) => {
    // This would toggle a detailed view of the use case
    showAlert(`Showing details for ${displayUsecases[index].usecase_id}`, 'info');
  };

  // Show current status message
  const showStatusMessage = (status, itemType, itemId) => {
    showAlert(`Current status: ${status}`, 'info');
  };

  // Normalize status values for consistent display
  const normalizeStatus = (status) => {
    if (!status) return 'Draft';
    
    const statusMap = {
      'INDRAFT': 'Draft',
      'Inprogress': 'In Progress',
      'In Progress': 'In Progress',
      'Draft': 'Draft',
      'Approved': 'Approved',
      'Reject': 'Reject'
    };
    
    return statusMap[status] || status;
  };

  // Handle bulk operations
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [bulkOperationType, setBulkOperationType] = useState('');

  const toggleItemSelection = (itemId) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const selectAllItems = () => {
    if (currentView === 'usecase') {
      setSelectedItems(new Set(displayUsecases.map(u => u.usecase_id)));
    } else if (currentView === 'requirement') {
      setSelectedItems(new Set(displayRequirements.map(r => r.req_id)));
    } else {
      setSelectedItems(new Set(displayTestcases.map(t => t.testcase_id)));
    }
  };

  const clearSelection = () => {
    setSelectedItems(new Set());
  };

  const handleBulkGenerate = async (type) => {
    if (selectedItems.size === 0) {
      showAlert('Please select items first', 'warning');
      return;
    }

    setBulkOperationType(type);
    
    if (type === 'requirement') {
      // Generate requirements for selected use cases
      const selectedUsecases = displayUsecases.filter(u => selectedItems.has(u.usecase_id));
      showAlert(`Generating requirements for ${selectedUsecases.length} selected use cases`, 'success');
      // Here you would call your API to generate requirements
    } else if (type === 'testcase') {
      // Generate testcases for selected requirements
      const selectedRequirements = displayRequirements.filter(r => selectedItems.has(r.req_id));
      showAlert(`Generating testcases for ${selectedRequirements.length} selected requirements`, 'success');
      // Here you would call your API to generate testcases
    }
    
    setSelectedItems(new Set());
  };

  // Bulk status change functionality
  const showBulkStatusChange = () => {
    if (selectedItems.size === 0) {
      showAlert('Please select items first', 'warning');
      return;
    }
    
    setActionModalConfig({
      type: 'input',
      title: 'Change Status for Selected Items',
      message: `Change status for ${selectedItems.size} selected requirement(s)`,
      inputs: [
        {
          key: 'status',
          label: 'New Status',
          type: 'select',
          options: [
            { value: 'Draft', label: 'Draft' },
            { value: 'In Progress', label: 'In Progress' },
            { value: 'Approved', label: 'Approved' },
            { value: 'Reject', label: 'Reject' }
          ],
          placeholder: 'Select new status'
        }
      ],
      onConfirm: handleBulkStatusChange,
      onCancel: () => setActionModalConfig({ ...actionModalConfig, visible: false }),
      confirmText: 'Update Status',
      cancelText: 'Cancel'
    });
    
    setActionModalConfig(prev => ({ ...prev, visible: true }));
  };

  const handleBulkStatusChange = async (inputs) => {
    try {
      setProcessing(true);
      const newStatus = inputs.status;
      const selectedRequirements = displayRequirements.filter(r => selectedItems.has(r.req_id));
      
      // Update status for all selected requirements
      for (const requirement of selectedRequirements) {
        await updateStatusRequirement(requirement.req_text, newStatus, requirement.req_id);
      }
      
      showAlert(`Status updated to ${newStatus} for ${selectedRequirements.length} requirement(s)`, 'success');
      setSelectedItems(new Set());
      setActionModalConfig({ ...actionModalConfig, visible: false });
      
      // Refresh requirements
      fetchRequirements();
    } catch (error) {
      showAlert('Error updating status: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Generate requirement from use case
  const generateRequirementFromUsecase = async (usecase) => {
    try {
      setProcessing(true);
      setDisplayMode('chat');
      
      const inputText = `Generate requirements based on this use case: ${usecase.usecase_name}`;
      
      const response = await axios.post('http://localhost:5000/systemengineering', {
        question: inputText,
        email: userEmail,
        organization_name: userOrganization,
        type_application: 'SystemEnginer',
        department: userDepartment,
        filename: selectedFile
      });

      if (response.data) {
        setDisplayRequirements([{ type: 'generated', content: response.data }]);
      }
    } catch (error) {
      showAlert('Error generating requirement from use case: ' + error.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Add table refs for scroll synchronization
  const requirementTableRef = useRef(null);
  const testcaseTableRef = useRef(null);

  // Tree-like sidebar helper functions
  const toggleModuleExpansion = (module, e) => {
    e.stopPropagation();
    setExpandedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(module)) {
        newSet.delete(module);
        // Also collapse all categories in this module
        setExpandedCategories(prevCat => {
          const newCatSet = new Set(prevCat);
          getCategoriesForModule(module).forEach(category => {
            newCatSet.delete(`${module}-${category}`);
          });
          return newCatSet;
        });
      } else {
        newSet.add(module);
      }
      return newSet;
    });
  };

  const toggleCategoryExpansion = (module, category, e) => {
    e.stopPropagation();
    const categoryKey = `${module}-${category}`;
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryKey)) {
        newSet.delete(categoryKey);
      } else {
        newSet.add(categoryKey);
      }
      return newSet;
    });
  };

  // Enhanced scroll synchronization function
  const syncTableScroll = (tableRef) => {
    if (!tableRef.current) return;

    const thead = tableRef.current.querySelector('thead');
    const tbody = tableRef.current.querySelector('tbody');
    
    if (!thead || !tbody) return;

    let isScrolling = false;
    
    // Sync horizontal scroll position with throttling
    const handleScroll = () => {
      if (!isScrolling) {
        requestAnimationFrame(() => {
          thead.scrollLeft = tbody.scrollLeft;
          
          // Add visual feedback for scroll boundaries
          const scrollLeft = tbody.scrollLeft;
          const scrollWidth = tbody.scrollWidth;
          const clientWidth = tbody.clientWidth;
          const scrollRight = scrollLeft + clientWidth;
          
          // Add classes for scroll indicators
          const container = tableRef.current;
          if (scrollLeft > 0) {
            container.classList.add('scrolled-left');
          } else {
            container.classList.remove('scrolled-left');
          }
          
          if (scrollRight < scrollWidth - 1) {
            container.classList.add('scrolled-right');
          } else {
            container.classList.remove('scrolled-right');
          }
          
          isScrolling = false;
        });
        isScrolling = true;
      }
    };
    
    // Add scroll event listener
    tbody.addEventListener('scroll', handleScroll, { passive: true });
    
    // Initial alignment
    thead.scrollLeft = tbody.scrollLeft;
    
    // Cleanup function
    return () => {
      tbody.removeEventListener('scroll', handleScroll);
    };
  };

  // Scroll synchronization disabled for natural table scrolling
  // useEffect(() => {
  //   const cleanupRequirement = syncTableScroll(requirementTableRef);
  //   const cleanupTestcase = syncTableScroll(testcaseTableRef);
  //   
  //   return () => {
  //     if (cleanupRequirement) cleanupRequirement();
  //     if (cleanupTestcase) cleanupTestcase();
  //   };
  // }, [displayRequirements, displayTestcases]);

  // Basic render functions
  const renderRequirementTable = () => (
    <div className="table-container requirement-table" ref={requirementTableRef}>
      {/* Bulk Operations Toolbar */}
      <div className="bulk-operations-toolbar">
        <div className="bulk-selection-info">
          <span>{selectedItems.size} item(s) selected</span>
        </div>
        <div className="bulk-actions">
          <button 
            className="bulk-action-btn select-all"
            onClick={selectAllItems}
            title="Select all items"
          >
            <i className="fas fa-check-double"></i> Select All
          </button>
          <button 
            className="bulk-action-btn clear-selection"
            onClick={clearSelection}
            title="Clear selection"
          >
            <i className="fas fa-square"></i> Clear
          </button>
          <button 
            className="bulk-action-btn generate-testcase"
            onClick={() => handleBulkGenerate('testcase')}
            disabled={selectedItems.size === 0}
            title="Generate testcases for selected requirements"
          >
            <i className="fas fa-vial"></i> Generate Testcases
          </button>
          <button 
            className="bulk-action-btn change-status"
            onClick={() => showBulkStatusChange()}
            disabled={selectedItems.size === 0}
            title="Change status for selected requirements"
          >
            <i className="fas fa-edit"></i> Change Status
          </button>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style={{ width: '5%' }}>
              <input 
                type="checkbox" 
                checked={selectedItems.size === displayRequirements.length && displayRequirements.length > 0}
                onChange={selectAllItems}
                title="Select all items"
              />
            </th>
            <th style={{ width: '10%' }}>Requirement ID</th>
            <th style={{ width: '25%' }}>Requirement Text</th>
            <th style={{ width: '12%' }}>Categories</th>
            <th style={{ width: '12%' }}>Requirement Type</th>
            <th style={{ width: '12%' }}>Module</th>
            <th style={{ width: '10%' }}>Status</th>
            <th style={{ width: '30%' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {displayRequirements.map((requirement, index) => (
            <tr 
              key={index}
              className={normalizeStatus(requirement.status) === 'Reject' ? 'rejected-row' : ''}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu1({
                  visible: true,
                  x: e.clientX,
                  y: e.clientY,
                  data: requirement,
                  type: 'requirement'
                });
              }}
            >
              <td>
                <input 
                  type="checkbox" 
                  checked={selectedItems.has(requirement.req_id)}
                  onChange={() => toggleItemSelection(requirement.req_id)}
                  title="Select this requirement"
                />
              </td>
              <td>{requirement.req_id}</td>
              <td>{requirement.req_text}</td>
              <td>{requirement.group_name}</td>
              <td>{requirement.req_type}</td>
              <td>{requirement.module}</td>
              <td 
                className={`status-badge status-${normalizeStatus(requirement.status)?.toLowerCase().replace(/\s+/g, '-')}`}
                onDoubleClick={() => showStatusMessage(normalizeStatus(requirement.status), 'requirement', requirement.req_id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setStatusContextMenu({
                    visible: true,
                    x: e.clientX,
                    y: e.clientY,
                    data: {
                      req_text: requirement.req_text,
                      req_id: requirement.req_id,
                      current_status: normalizeStatus(requirement.status)
                    }
                  });
                }}
                style={{ cursor: 'pointer' }}
                title="Double-click to view current status, Right-click to change status"
              >
                {normalizeStatus(requirement.status)}
              </td>
              <td className="actions-cell">
                <div className="actions-buttons">
                <button 
                    className="btn-like generate-testcase-btn"
                  onClick={() => generateTestcase(requirement.req_text, requirement.req_id, requirement.group_name, requirement.module)}
                >
                  Generate Testcase
                </button>
                <button 
                    className="btn-like matlab-code-btn"
                  onClick={() => generateMatlabCode(requirement.req_text)}
                >
                  MATLAB Code
                </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderTestcaseTable = () => (
    <div className="table-container testcase-table" ref={testcaseTableRef}>
      {/* Bulk Operations Toolbar */}
      <div className="bulk-operations-toolbar">
        <div className="bulk-selection-info">
          <span>{selectedItems.size} item(s) selected</span>
        </div>
        <div className="bulk-actions">
          <button 
            className="bulk-action-btn select-all"
            onClick={selectAllItems}
            title="Select all items"
          >
            <i className="fas fa-check-double"></i> Select All
          </button>
          <button 
            className="bulk-action-btn clear-selection"
            onClick={clearSelection}
            title="Clear selection"
          >
            <i className="fas fa-square"></i> Clear
          </button>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style={{ width: '5%' }}>
              <input 
                type="checkbox" 
                checked={selectedItems.size === displayTestcases.length && displayTestcases.length > 0}
                onChange={selectAllItems}
                title="Select all items"
              />
            </th>
            <th style={{ width: '8%' }}>Testcase ID</th>
            <th style={{ width: '15%' }}>Title</th>
            <th style={{ width: '10%' }}>Module</th>
            <th style={{ width: '12%' }}>Group Name</th>
            <th style={{ width: '15%' }}>Objective</th>
            <th style={{ width: '15%' }}>Test Step</th>
            <th style={{ width: '10%' }}>Expected Result</th>
            <th style={{ width: '10%' }}>Actual Result</th>
          </tr>
        </thead>
        <tbody>
          {displayTestcases.map((testcase, index) => (
            <tr 
              key={index}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu1({
                  visible: true,
                  x: e.clientX,
                  y: e.clientY,
                  data: testcase,
                  type: 'testcase'
                });
              }}
            >
              <td>
                <input 
                  type="checkbox" 
                  checked={selectedItems.has(testcase.testcase_id)}
                  onChange={() => toggleItemSelection(testcase.testcase_id)}
                  title="Select this testcase"
                />
              </td>
              <td>{testcase.testcase_id}</td>
              <td>{testcase.tittel}</td>
              <td>{testcase.module}</td>
              <td>{testcase.group_name}</td>
              <td>{testcase.objective}</td>
              <td>{testcase.test_step}</td>
              <td>{testcase.expected_result}</td>
              <td>{testcase.actual_result}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderUsecaseTable = () => (
    <div className="table-container usecase-table">
      {/* Bulk Operations Toolbar */}
      <div className="bulk-operations-toolbar">
        <div className="bulk-selection-info">
          <span>{selectedItems.size} item(s) selected</span>
        </div>
        <div className="bulk-actions">
          <button 
            className="bulk-action-btn select-all"
            onClick={selectAllItems}
            title="Select all items"
          >
            <i className="fas fa-check-double"></i> Select All
          </button>
          <button 
            className="bulk-action-btn clear-selection"
            onClick={clearSelection}
            title="Clear selection"
          >
            <i className="fas fa-square"></i> Clear
          </button>
          <button 
            className="bulk-action-btn generate-requirement"
            onClick={() => handleBulkGenerate('requirement')}
            disabled={selectedItems.size === 0}
            title="Generate requirements for selected use cases"
          >
            <i className="fas fa-magic"></i> Generate Requirements
          </button>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style={{ width: '5%' }}>
              <input 
                type="checkbox" 
                checked={selectedItems.size === displayUsecases.length && displayUsecases.length > 0}
                onChange={selectAllItems}
                title="Select all items"
              />
            </th>
            <th style={{ width: '12%' }}>Use Case ID</th>
            <th style={{ width: '25%' }}>Use Case Name</th>
            <th style={{ width: '18%' }}>Actor</th>
            <th style={{ width: '12%' }}>Module</th>
            <th style={{ width: '10%' }}>Category</th>
            <th style={{ width: '10%' }}>Status</th>
            <th style={{ width: '25%' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {displayUsecases.map((usecase, index) => (
            <tr 
              key={index}
              className={normalizeStatus(usecase.status) === 'Reject' ? 'rejected-row' : ''}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu1({
                  visible: true,
                  x: e.clientX,
                  y: e.clientY,
                  data: usecase,
                  type: 'usecase'
                });
              }}
            >
              <td>
                <input 
                  type="checkbox" 
                  checked={selectedItems.has(usecase.usecase_id)}
                  onChange={() => toggleItemSelection(usecase.usecase_id)}
                  title="Select this use case"
                />
              </td>
              <td>{usecase.usecase_id}</td>
              <td>
                <div className="usecase-name-cell">
                  <span className="usecase-name-text">{usecase.usecase_name}</span>
                  <button 
                    className="expand-details-btn"
                    onClick={() => toggleUsecaseDetails(index)}
                    title="Click to view full details"
                  >
                    <i className="fas fa-expand-alt"></i>
                  </button>
                </div>
              </td>
              <td>{usecase.actor}</td>
              <td>{usecase.module}</td>
              <td>{usecase.category}</td>
              <td 
                className={`status-badge status-${normalizeStatus(usecase.status)?.toLowerCase().replace(/\s+/g, '-')}`}
                onDoubleClick={() => showStatusMessage(normalizeStatus(usecase.status), 'usecase', usecase.usecase_id)}
                title="Double-click to view current status"
                style={{ cursor: 'pointer' }}
              >
                {normalizeStatus(usecase.status)}
              </td>
              <td className="actions-cell">
                <div className="actions-buttons">
                  <button 
                    className="btn-like generate-requirement-btn"
                    onClick={() => generateRequirementFromUsecase(usecase)}
                  >
                    Generate Requirement
                  </button>
                  <button 
                    className="btn-like matlab-code-btn"
                    onClick={() => generateMatlabCode(usecase.usecase_name)}
                  >
                    MATLAB Code
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderSidebar = () => (
    <div className="sidebar">
      <h3>{currentView === 'usecase' ? 'Use Case Hierarchy' : currentView === 'requirement' ? 'Requirement Hierarchy' : 'Testcase Hierarchy'}</h3>

      <div className="file-selection-container">
        <div className="custom-dropdown">
          <div 
            className="dropdown-trigger"
            onClick={() => setShowFileDropdown(!showFileDropdown)}
          >
            <span className="selected-file-text">
              {selectedFile || "Select a file..."}
            </span>
            <i className={`fas fa-chevron-down dropdown-arrow ${showFileDropdown ? 'rotated' : ''}`}></i>
          </div>
          
          {showFileDropdown && (
            <div className="dropdown-menu">
              {files.length === 0 ? (
                <div className="no-files-message">
                  <i className="fas fa-folder-open"></i>
                  <span>No files available</span>
                </div>
              ) : (
                files.map(file => (
                  <div 
                    key={file} 
                    className={`dropdown-item ${selectedFile === file ? 'selected' : ''}`}
                    onClick={() => {
                      selectFile(file);
                      setShowFileDropdown(false);
                    }}
                  >
                    <span
                      className="file-name"
                      title={file}
                      style={{ color: 'black', fontWeight: 'bold' }}
                    >
                      {file}
                    </span>

                    <button
                      className={`delete-file-btn ${deletingFile === file ? 'deleting' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteOrgFile(file);
                      }}
                      title={`Delete ${file}`}
                      disabled={deletingFile === file}
                    >
                      {deletingFile === file ? (
                        <FontAwesomeIcon icon={faSpinner} spin className="delete-icon" />
                      ) : (
                        <FontAwesomeIcon icon={faTrash} className="delete-icon" />
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <p><b>OEM Project Name ({currentView === 'requirement' ? requirementCount : testcases.length})</b></p>

      <div className="module-list">
        {currentView === 'usecase' ? (
          // Use Case View
          modules.map(module => {
            const moduleUsecases = usecases.filter(u => u.module === module);
            const isModuleExpanded = expandedModules.has(module);

            return (
              <div key={module} className="tree-module">
                <div
                  className="module-header tree-node"
                  style={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  <div 
                    className="module-toggle"
                    onClick={(e) => toggleModuleExpansion(module, e)}
                    style={{ display: 'inline-flex', alignItems: 'center', marginRight: '8px' }}
                  >
                    <i className={`fas ${isModuleExpanded ? 'fa-chevron-down' : 'fa-chevron-right'} tree-icon`}></i>
                  </div>
                  <div 
                    className="module-content"
                    onClick={(e) => toggleModuleExpansion(module, e)}
                    style={{ display: 'inline-flex', alignItems: 'center', flex: 1 }}
                  >
                    <i className="fas fa-project-diagram" style={{ marginRight: '8px' }}></i> 
                    {module} ({moduleUsecases.length})
                  </div>
                </div>

                {isModuleExpanded && (
                  <div className="tree-categories">
                    {getCategoriesForModule(module).map(category => {
                      const usecasesInCategory = usecases.filter(u => u.module === module && u.category === category);
                      const categoryKey = `${module}-${category}`;
                      const isCategoryExpanded = expandedCategories.has(categoryKey);

                      return (
                        <div key={categoryKey} className="tree-category">
                          <div
                            className="category-item tree-node"
                            style={{ cursor: 'pointer', paddingLeft: '20px' }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setCurrentCategory(category);
                              setCurrentModule(module);
                              setContextMenu({
                                visible: true,
                                x: e.clientX,
                                y: e.clientY,
                                category,
                                module,
                                type: 'usecase-category'
                              });
                            }}
                          >
                            <div 
                              className="category-toggle"
                              onClick={(e) => toggleCategoryExpansion(module, category, e)}
                              style={{ display: 'inline-flex', alignItems: 'center', marginRight: '8px' }}
                            >
                              <i className={`fas ${isCategoryExpanded ? 'fa-chevron-down' : 'fa-chevron-right'} tree-icon`}></i>
                            </div>
                            <div 
                              className="category-content"
                              onClick={(e) => toggleCategoryExpansion(module, category, e)}
                              style={{ display: 'inline-flex', alignItems: 'center', flex: 1 }}
                            >
                              <i className="fas fa-folder" style={{ marginRight: '8px' }}></i>
                              {category} ({usecasesInCategory.length})
                            </div>
                          </div>

                          {isCategoryExpanded && (
                            <ul className="tree-items" style={{ paddingLeft: '40px' }}>
                              {usecasesInCategory.map(usecase => (
                                <li 
                                  key={usecase.usecase_id}
                                  className="usecase-item tree-item"
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setContextMenu1({
                                      visible: true,
                                      x: e.clientX,
                                      y: e.clientY,
                                      data: usecase,
                                      type: 'usecase'
                                    });
                                  }}
                                  style={{ cursor: 'context-menu' }}
                                  onClick={() => showUsecases([usecase])}
                                >
                                  <i className="fas fa-file-alt" style={{ marginRight: '8px' }}></i>
                                  {usecase.usecase_id}: {usecase.usecase_name.substring(0, 30)}...
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        ) : currentView === 'requirement' ? (
          // Requirement View
          modules.map(module => {
            const moduleReqs = requirements.filter(r => r.module === module);
            const isModuleExpanded = expandedModules.has(module);

            return (
              <div key={module} className="tree-module">
                <div
                  className="module-header tree-node"
                  style={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  <div 
                    className="module-toggle"
                    onClick={(e) => toggleModuleExpansion(module, e)}
                    style={{ display: 'inline-flex', alignItems: 'center', marginRight: '8px' }}
                  >
                    <i className={`fas ${isModuleExpanded ? 'fa-chevron-down' : 'fa-chevron-right'} tree-icon`}></i>
                  </div>
                  <div 
                    className="module-content"
                    onClick={(e) => toggleModuleExpansion(module, e)}
                    style={{ display: 'inline-flex', alignItems: 'center', flex: 1 }}
                  >
                    <i className="fas fa-tools" style={{ marginRight: '8px' }}></i> 
                    {module} ({moduleReqs.length})
                  </div>
                </div>

                {isModuleExpanded && (
                  <div className="tree-categories">
                    {getCategoriesForModule(module).map(category => {
                      const reqs = getRequirementsForCategory(module, category);
                      const categoryKey = `${module}-${category}`;
                      const isCategoryExpanded = expandedCategories.has(categoryKey);

                      return (
                        <div key={categoryKey} className="tree-category">
                          <div
                            className="category-item tree-node"
                            style={{ cursor: 'pointer', paddingLeft: '20px' }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setCurrentCategory(category);
                              setCurrentModule(module);
                              setContextMenu({
                                visible: true,
                                x: e.clientX,
                                y: e.clientY,
                                category,
                                module,
                                type: 'requirement-category'
                              });
                            }}
                          >
                            <div 
                              className="category-toggle"
                              onClick={(e) => toggleCategoryExpansion(module, category, e)}
                              style={{ display: 'inline-flex', alignItems: 'center', marginRight: '8px' }}
                            >
                              <i className={`fas ${isCategoryExpanded ? 'fa-chevron-down' : 'fa-chevron-right'} tree-icon`}></i>
                            </div>
                            <div 
                              className="category-content"
                              onClick={(e) => toggleCategoryExpansion(module, category, e)}
                              style={{ display: 'inline-flex', alignItems: 'center', flex: 1 }}
                            >
                              <i className="fas fa-folder" style={{ marginRight: '8px' }}></i>
                              {category} ({reqs.length})
                            </div>
                          </div>

                          {isCategoryExpanded && (
                            <ul className="tree-items" style={{ paddingLeft: '40px' }}>
                              {reqs.map(req => (
                                <li 
                                  key={req.req_id}
                                  className="requirement-item tree-item"
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setContextMenu1({
                                      visible: true,
                                      x: e.clientX,
                                      y: e.clientY,
                                      data: req,
                                      type: 'requirement'
                                    });
                                  }}
                                  style={{ cursor: 'context-menu' }}
                                  onClick={() => showRequirements([req])}
                                >
                                  <i className="fas fa-file-alt" style={{ marginRight: '8px' }}></i>
                                  {req.req_id}: {req.req_text.substring(0, 30)}...
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          // Testcase View
          modules.map(module => {
            const moduleTestcases = testcases.filter(t => t.module === module);
            const isModuleExpanded = expandedModules.has(module);
            console.log('Module Testcases:', moduleTestcases);

            return (
              <div key={module} className="tree-module">
                <div
                  className="module-header tree-node"
                  style={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  <div 
                    className="module-toggle"
                    onClick={(e) => toggleModuleExpansion(module, e)}
                    style={{ display: 'inline-flex', alignItems: 'center', marginRight: '8px' }}
                  >
                    <i className={`fas ${isModuleExpanded ? 'fa-chevron-down' : 'fa-chevron-right'} tree-icon`}></i>
                  </div>
                  <div 
                    className="module-content"
                    onClick={(e) => toggleModuleExpansion(module, e)}
                    style={{ display: 'inline-flex', alignItems: 'center', flex: 1 }}
                  >
                    <i className="fas fa-vial" style={{ marginRight: '8px' }}></i> 
                    {module} ({moduleTestcases.length})
                  </div>
                </div>

                {isModuleExpanded && (
                  <div className="tree-categories">
                    {getCategoriesForModule(module).map(category => {
                      const testcasesInCategory = testcases.filter(t => t.module === module && t.group_name === category);
                      const categoryKey = `${module}-${category}`;
                      const isCategoryExpanded = expandedCategories.has(categoryKey);
                      console.log('Testcases in Category:', testcasesInCategory);

                      return (
                        <div key={categoryKey} className="tree-category">
                          <div
                            className="category-item tree-node"
                            style={{ cursor: 'pointer', paddingLeft: '20px' }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setCurrentCategory(category);
                              setCurrentModule(module);
                              setContextMenu({
                                visible: true,
                                x: e.clientX,
                                y: e.clientY,
                                category,
                                module,
                                type: 'testcase-category'
                              });
                            }}
                          >
                            <div 
                              className="category-toggle"
                              onClick={(e) => toggleCategoryExpansion(module, category, e)}
                              style={{ display: 'inline-flex', alignItems: 'center', marginRight: '8px' }}
                            >
                              <i className={`fas ${isCategoryExpanded ? 'fa-chevron-down' : 'fa-chevron-right'} tree-icon`}></i>
                            </div>
                            <div 
                              className="category-content"
                              onClick={(e) => toggleCategoryExpansion(module, category, e)}
                              style={{ display: 'inline-flex', alignItems: 'center', flex: 1 }}
                            >
                              <i className="fas fa-folder" style={{ marginRight: '8px' }}></i>
                              {category} ({testcasesInCategory.length})
                            </div>
                          </div>

                          {isCategoryExpanded && (
                            <ul className="tree-items" style={{ paddingLeft: '40px' }}>
                              {testcasesInCategory.map(testcase => (
                                <li 
                                  key={testcase.testcase_id}
                                  className="requirement-item tree-item"
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setContextMenu1({
                                      visible: true,
                                      x: e.clientX,
                                      y: e.clientY,
                                      data: testcase,
                                      type: 'testcase'
                                    });
                                  }}
                                  style={{ cursor: 'context-menu' }}
                                  onClick={() => showTestcases([testcase])}
                                >
                                  <i className="fas fa-file-alt" style={{ marginRight: '8px' }}></i>
                                  {testcase.testcase_id}: {testcase.tittel.substring(0, 30)}...
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );



  const fileInputRef = useRef(null);
  const requirementFileInputRef = useRef(null);
  const testcaseFileInputRef = useRef(null);
  const usecaseFileInputRef = useRef(null);

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = null; // reset file input
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      uploadOrgFile(file);
    }
  };

  const handleRequirementFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      uploadAllRequirement(file);
    }
  };

  const handleTestcaseFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (currentCategory && currentModule) {
        uploadTestcaseCategories(file, currentCategory, currentModule);
      }
    }
  };

  const handleUsecaseFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // uploadUsecase(file); // This would be implemented
      showAlert('Use case upload functionality will be implemented', 'info');
    }
  };

  // ---------------- Project name management ----------------

  const checkProjectName = () => {
    // Load saved projects from localStorage (or initialize empty)
    const savedProjects = JSON.parse(localStorage.getItem("availableProjects")) || [];

    // Fallback sample projects if none exist yet
    const defaultProjects = [
      "OEM Project Alpha",
      "System Engineering Beta",
      "Vehicle Control Gamma",
      "Smart Car Delta",
    ];

    const projectsToUse = savedProjects.length > 0 ? savedProjects : defaultProjects;
    setAvailableProjects(projectsToUse);

    // Check if a project was previously selected
    const storedProjectName = localStorage.getItem("selectedProjectName");

    if (!storedProjectName) {
      // No project chosen yet → pick the first one by default
      const defaultProject = projectsToUse[0];
      setProjectName(defaultProject);
      localStorage.setItem("selectedProjectName", defaultProject);
      localStorage.setItem("availableProjects", JSON.stringify(projectsToUse));
      loadProjectData(defaultProject);
    } else {
      setProjectName(storedProjectName);
      loadProjectData(storedProjectName);
    }
  };

  // Load project-specific environment (requirements/testcases/usecases)
  const loadProjectData = (projectName) => {
    // Clear old environment
    setRequirements([]);
    setTestcases([]);
    setUsecases([]);

    // Here you can call your backend APIs with projectName as a parameter
    showAlert(`Loading project environment: ${projectName}`, "info");

    // Example: fetch requirements only for this project
    // axios.post("http://localhost:5000/get_requirements", { projectName, email: userEmail })
    //   .then(res => setRequirements(res.data))
    //   .catch(err => showAlert("Error loading requirements: " + err.message, "error"));
  };

  // Handle new project creation
  const handleProjectNameSubmit = () => {
    if (projectName.trim()) {
      const trimmedName = projectName.trim();

      // If it's a new project → add to list
      if (!availableProjects.includes(trimmedName)) {
        const updatedProjects = [...availableProjects, trimmedName];
        setAvailableProjects(updatedProjects);
        localStorage.setItem("availableProjects", JSON.stringify(updatedProjects));
      }

      localStorage.setItem("selectedProjectName", trimmedName);
      setShowProjectNameModal(false);
      loadProjectData(trimmedName);
      showAlert(`Project "${trimmedName}" selected successfully`, "success");
    } else {
      showAlert("Please enter a valid project name", "error");
    }
  };

  // Trigger project name modal
  const changeProjectName = () => {
    setShowProjectNameModal(true);
  };

  // Handle project dropdown change
  // ----------------- Handle Project Change -----------------
  const handleProjectChange = (newProjectName) => {
    // Update state
    setProjectName(newProjectName);

    // Save selected project
    localStorage.setItem("selectedProjectName", newProjectName);

    // Reset all environment data so there is no link between projects
    setRequirements([]);
    setTestcases([]);
    setUsecases([]);
    setFiles([]);
    setDisplayRequirements([]);
    setDisplayTestcases([]);
    setRequirementCount(0);
    setModules([]);

    // Load data for the new project
    loadProjectData(newProjectName);

    // Notify user
    showAlert(`Switched to project: ${newProjectName}`, "success");
  };


// ----------------- Close context menus & dropdowns -----------------
useEffect(() => {
  const handleClickOutside = (event) => {
    if (contextMenu.visible) {
      setContextMenu({ ...contextMenu, visible: false });
    }
    if (contextMenu1.visible) {
      setContextMenu1({ ...contextMenu1, visible: false });
    }
    if (statusContextMenu.visible) {
      setStatusContextMenu({ ...statusContextMenu, visible: false });
    }

    // Close file dropdown when clicking outside
    const dropdownContainer = event.target.closest(".custom-dropdown");
    if (!dropdownContainer && showFileDropdown) {
      setShowFileDropdown(false);
    }
  };

  const handleEscapeKey = (event) => {
    if (event.key === "Escape") {
      if (showFileDropdown) {
        setShowFileDropdown(false);
      }
      if (showDumpOptionsModal) {
        setShowDumpOptionsModal(false);
        setDumpType("");
      }
      if (showCategorySelectionModal) {
        setShowCategorySelectionModal(false);
        setSelectedDumpOption("");
        setDumpType("");
      }
      if (showDumpFormatModal) {
        setShowDumpFormatModal(false);
        setSelectedDumpOption("");
        setSelectedCategory("");
        setSelectedModule("");
        setDumpType("");
      }
    }
  };

  document.addEventListener("click", handleClickOutside);
  document.addEventListener("keydown", handleEscapeKey);

  return () => {
    document.removeEventListener("click", handleClickOutside);
    document.removeEventListener("keydown", handleEscapeKey);
  };
}, [
  contextMenu.visible,
  contextMenu1.visible,
  statusContextMenu.visible,
  showFileDropdown,
  showDumpOptionsModal,
  showCategorySelectionModal,
  showDumpFormatModal,
  showActionModal,
]);



  // Add modal animation styles
  useEffect(() => {
    if (!document.getElementById('modal-animations')) {
      const style = document.createElement('style');
      style.id = 'modal-animations';
      style.textContent = `
        @keyframes modalSlideIn {
          from {
            opacity: 0;
            transform: translateY(-50px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        
        @keyframes modalFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        
        .modal-overlay {
          animation: modalFadeIn 0.3s ease-out;
        }
        
        .action-modal {
          animation: modalSlideIn 0.3s ease-out;
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  return (
    <div className="system-eng-container">
      {/* Header Row with Logo and Tabs */}
      <div className="header-row">
        <div className="logo-section">
          <img src={logo} alt="SAMSAN Logo" className="logo-image" />
        </div>
        <div className="tab-navigation">
             <div 
               className={`tab-item ${currentView === 'usecase' && !showProfile && !showHelp ? 'active' : ''}`}
               onClick={() => {
                 setCurrentView('usecase');
                 setShowProfile(false);
                 setShowSettings(false);
                 setShowHelp(false);
               }}
             >
               Use Case
             </div>
                       <div 
               className={`tab-item ${currentView === 'requirement' && !showProfile && !showHelp ? 'active' : ''}`}
               onClick={() => {
                 setCurrentView('requirement');
                 setShowProfile(false);
                 setShowSettings(false);
                 setShowHelp(false);
               }}
             >
               Requirement
             </div>
             <div 
               className={`tab-item ${currentView === 'testcase' && !showProfile && !showHelp ? 'active' : ''}`}
               onClick={() => {
                 setCurrentView('testcase');
                 setShowProfile(false);
                 setShowSettings(false);
                 setShowHelp(false);
               }}
             >
               Testcase
             </div>
             <div 
               className={`tab-item ${showHelp ? 'active' : ''}`}
               onClick={() => {
                 setShowHelp(true);
                 setShowProfile(false);
                 setShowSettings(false);
                 setCurrentView('requirement');
               }}
             >
               Help
             </div>
             <div 
               className={`tab-item ${showProfile ? 'active' : ''}`}
               onClick={() => {
                 setShowProfile(true);
                 setShowSettings(false);
                 setShowHelp(false);
                 setCurrentView('requirement');
               }}
             >
               Profile
             </div>
        </div>
      </div>

      {/* Main Content Row */}
      <div className="main-content-row">
        {/* Sidebar - 25% */}
        <div className="sidebar-section">
          {renderSidebar()}
        </div>
        <div className="main-content-section">
          {/* Toolbar - Only show when not in Help or Profile tabs */}
          {!showHelp && !showProfile && (
            <div className="toolbar">
            <div className="toolbar-left">
              <button 
                className={`toolbar-button ${displayMode === 'graph' ? 'active' : 'inactive'}`}
                onClick={() => {
                  setDisplayMode('graph');
                  currentView === 'requirement' ? showGraph() : showTestcaseGraph();
                }}
                title="View data in graphical format"
              >
                <i className="fas fa-chart-line"></i>
                <span>Graphical View</span>
              </button>
              
              <button 
                className={`toolbar-button ${displayMode === 'table' ? 'active' : 'inactive'}`}
                onClick={() => setDisplayMode('table')}
                title="View data in table format"
              >
                <i className="fas fa-table"></i>
                <span>{currentView === 'usecase' ? 'Use Case List' : currentView === 'requirement' ? 'Requirement List' : 'Testcase List'}</span>
              </button>
            </div>

            <div className="toolbar-center">
              <div className="search-container">
                <div className={`search-input-wrapper ${searchQuery ? 'search-active' : ''}`}>
                  <i className="fas fa-search search-icon"></i>
                  <input
                    type="text"
                    className="search-input"
                    placeholder={`Search ${currentView === 'usecase' ? 'use cases' : currentView === 'requirement' ? 'requirements' : 'testcases'}...`}
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        currentView === 'usecase' ? searchUsecases() : currentView === 'requirement' ? searchRequirements() : searchTestcases();
                      }
                    }}
                  />
                  {searchQuery && (
                    <button 
                      className="clear-search-button"
                      onClick={clearSearch}
                      title="Clear search"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  )}
                </div>
                {!showSettings && !showProfile && !showHelp && (
                  <div className="search-stats">
                    {searchQuery && (
                      <span className="search-count">
                        {currentView === 'usecase' 
                          ? `${displayUsecases.length} of ${usecases.length} use cases`
                          : currentView === 'requirement' 
                          ? `${displayRequirements.length} of ${requirements.length} requirements`
                          : `${displayTestcases.length} of ${testcases.length} testcases`
                        }
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="toolbar-right">
              <button 
                className="toolbar-button settings"
                onClick={() => {
                  setShowSettings(!showSettings);
                  setShowProfile(false);
                  setShowHelp(false);
                }}
                title="Open settings"
              >
                <i className="fas fa-cog"></i>
                <span>Settings</span>
              </button>
            </div>
          </div>
          )}

          {/* Content Area */}
          <div className={`content-area ${showHelp || showProfile ? 'full-height' : ''}`}>
            {processing && (
              <div className="processing-icon">
                <i className="fas fa-spinner fa-spin"></i>
                Processing...
              </div>
            )}

            {showSettings && (
              <div className="settings-panel">
                <h3>Settings - {currentView === 'usecase' ? 'Use Cases' : currentView === 'requirement' ? 'Requirements' : 'Testcases'}</h3>
                <div className="settings-content">
                  <div className="setting-item">
                    <label>Selected File: {selectedFile || 'None'}</label>
                  </div>
                  
                  {/* Context-Aware Settings Action Buttons */}
                  <div className="settings-actions">
                    {currentView === 'usecase' ? (
                      <>
                        <button 
                          className="settings-btn"
                          onClick={generateTraceabilityMatrix}
                          title="Generate use case traceability matrix"
                        >
                          <i className="fas fa-sitemap"></i> Traceability Matrix
                        </button>
                        <button 
                          className="settings-btn"
                          onClick={() => handleDumpOptionsClick('usecase')}
                          title="Generate use case dump by categories"
                        >
                          <i className="fas fa-database"></i> Use Case Dump
                        </button>
                        <button 
                          className="settings-btn"
                          onClick={() => {
                            if (usecaseFileInputRef.current) {
                              usecaseFileInputRef.current.value = null;
                              usecaseFileInputRef.current.click();
                            }
                          }}
                          title="Upload use case file"
                        >
                          <i className="fas fa-upload"></i> Use Case Upload
                        </button>
                      </>
                    ) : currentView === 'requirement' ? (
                      <>
                        <button 
                          className="settings-btn"
                          onClick={generateTraceabilityMatrix}
                          title="Generate requirements traceability matrix"
                        >
                          <i className="fas fa-sitemap"></i> Traceability Matrix
                        </button>
                        <button 
                          className="settings-btn"
                          onClick={() => handleDumpOptionsClick('requirement')}
                          title="Generate requirement dump by categories"
                        >
                          <i className="fas fa-database"></i> Requirement Dump
                        </button>
                        <button 
                          className="settings-btn"
                          onClick={() => {
                            if (requirementFileInputRef.current) {
                              requirementFileInputRef.current.value = null;
                              requirementFileInputRef.current.click();
                            }
                          }}
                          title="Upload requirements file"
                        >
                          <i className="fas fa-upload"></i> Requirement Upload
                        </button>
                      </>
                    ) : (
                      <>
                        <button 
                          className="settings-btn"
                          onClick={generateTraceabilityMatrix}
                          title="Generate testcase traceability matrix"
                        >
                          <i className="fas fa-sitemap"></i> Traceability Matrix
                        </button>
                        <button 
                          className="settings-btn"
                          onClick={() => handleDumpOptionsClick('testcase')}
                          title="Generate testcase dump by categories"
                        >
                          <i className="fas fa-database"></i> Testcase Dump
                        </button>
                        <button 
                          className="settings-btn"
                          onClick={() => {
                            const fileInput = document.createElement('input');
                            fileInput.type = 'file';
                            fileInput.accept = '.xlsx,.xls';
                            fileInput.onchange = (e) => {
                              const file = e.target.files[0];
                              if (file) {
                                uploadTestcase(file);
                              }
                            };
                            fileInput.click();
                          }}
                          title="Upload testcase file"
                        >
                          <i className="fas fa-upload"></i> Testcase Upload
                        </button>
                      </>
                    )}
                  </div>
                  
                  {/* Additional Settings Info */}
                  <div className="settings-info">
                    <div className="setting-item">
                      <label>Current View:</label>
                      <span className="setting-value">
                        {currentView === 'usecase' ? 'Use Cases' : currentView === 'requirement' ? 'Requirements' : 'Testcases'}
                      </span>
                    </div>
                    <div className="setting-item">
                      <label>Items Count:</label>
                      <span className="setting-value">
                        {currentView === 'usecase' ? usecases.length : currentView === 'requirement' ? requirements.length : testcases.length}
                      </span>
                    </div>
                    <div className="setting-item">
                      <label>Modules:</label>
                      <span className="setting-value">{modules.length}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showProfile && (
              <div className="profile-panel">
                <h3>User Profile</h3>
                <div className="profile-content">
                  <div className="profile-item">
                    <label>User Name:</label>
                    <span>{userName}</span>
                  </div>
                  <div className="profile-item">
                    <label>Email:</label>
                    <span>{userEmail}</span>
                  </div>
                  <div className="profile-item">
                    <label>Department:</label>
                    <span>{userDepartment}</span>
                  </div>
                  <div className="profile-item">
                    <label>Organization:</label>
                    <span>{userOrganization}</span>
                  </div>
                  <div className="profile-item">
                    <label>Role:</label>
                    <span>{isDphead ? 'Department Head' : 'User'}</span>
                  </div>
                  <div className="profile-item">
                    <label>Selected File:</label>
                    <span>{selectedFile || 'None'}</span>
                  </div>
                  
                  <div className="profile-actions">
                    <button 
                      className="profile-btn"
                      onClick={() => {
                        localStorage.clear();
                        window.location.reload();
                      }}
                    >
                      <i className="fas fa-sign-out-alt"></i> Logout
                    </button>
                  </div>
                </div>
              </div>
            )}

            {showHelp && (
              <div className="help-panel">
                <h3>Help & Documentation</h3>
                <div className="help-content">
                  <div className="help-section">
                    <h4><i className="fas fa-book"></i> Getting Started</h4>
                    <p>Welcome to SAMSAN System Engineering Tool. This application helps you manage use cases, requirements and testcases for your projects.</p>
                  </div>
                  
                  <div className="help-section">
                    <h4><i className="fas fa-project-diagram"></i> Use Case Tab</h4>
                    <ul>
                      <li>View and manage project use cases</li>
                      <li>Generate requirements from use cases</li>
                      <li>Use toolbar buttons to switch between table, graph, and chat views</li>
                      <li>Search use cases using the search bar</li>
                    </ul>
                  </div>
                  
                  <div className="help-section">
                    <h4><i className="fas fa-list"></i> Requirements Tab</h4>
                    <ul>
                      <li>View and manage project requirements</li>
                      <li>Use toolbar buttons to switch between table, graph, and chat views</li>
                      <li>Right-click on sidebar items for context menu options</li>
                      <li>Search requirements using the search bar</li>
                    </ul>
                  </div>
                  
                  <div className="help-section">
                    <h4><i className="fas fa-vial"></i> Testcase Tab</h4>
                    <ul>
                      <li>View and manage testcases</li>
                      <li>Generate testcases from requirements</li>
                      <li>Organize testcases by categories and modules</li>
                    </ul>
                  </div>
                  
                  <div className="help-section">
                    <h4><i className="fas fa-cog"></i> Settings</h4>
                    <ul>
                      <li>Generate traceability matrix</li>
                      <li>Export requirement and testcase dumps</li>
                      <li>Manage system configurations</li>
                    </ul>
                  </div>
                  
                  <div className="help-section">
                    <h4><i className="fas fa-question-circle"></i> Support</h4>
                    <p>For technical support, please contact your system administrator or refer to the user manual.</p>
                  </div>
                </div>
              </div>
            )}
            
            {/* Use Case Tab Content - Only show when no other panels are active */}
            {currentView === 'usecase' && !showProfile && !showSettings && !showHelp && (
              <>
                {displayMode === 'table' && (
                  <>
                    {renderUsecaseTable()}
                    <div className="usecase-actions">
                      <button 
                        className="usecase-action-btn upload"
                        onClick={() => {
                          if (usecaseFileInputRef.current) {
                            usecaseFileInputRef.current.value = null;
                            usecaseFileInputRef.current.click();
                          }
                        }}
                        title="Upload one pager document"
                      >
                        <i className="fas fa-upload"></i>
                        <span>Upload One Pager</span>
                      </button>
                      
                      <button 
                        className="usecase-action-btn generate"
                        onClick={() => {
                          showInputModal(
                            'Generate Use Case',
                            'Enter details to generate a new use case',
                            [
                              { key: 'usecaseDescription', label: 'Use Case Description', type: 'textarea', placeholder: 'Describe the use case...' },
                            ],
                            async (inputs) => {
                              if (inputs.usecaseDescription) {
                                showAlert(`Generating use case for: ${inputs.usecaseDescription}`, 'success');
                                // Here you would call your API to generate use cases
                              }
                            }
                          );
                        }}
                        title="Generate new use case"
                      >
                        <i className="fas fa-magic"></i>
                        <span>Generate Use Case</span>
                      </button>
                    </div>
                  </>
                )}
                {displayMode === 'graph' && (
                  <div className="graph-container">
                    <div className="graph-header">
                      <h3 style={{ textAlign: 'center', marginBottom: '20px', color: '#2c3e50' }}>
                        Use Cases Analysis Dashboard
                      </h3>
                    </div>
                    
                    <div className="charts-grid" style={{ 
                      display: 'grid', 
                      gridTemplateColumns: '1fr 1fr', 
                      gap: '20px', 
                      height: '70vh',
                      marginBottom: '20px' 
                    }}>
                      {/* Module Distribution Chart */}
                      <div className="chart-card" style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '20px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                        border: '1px solid #e1e5e9'
                      }}>
                        <h4 style={{ 
                          textAlign: 'center', 
                          marginBottom: '15px', 
                          color: '#667eea',
                          fontSize: '16px',
                          fontWeight: '600'
                        }}>
                          Use Cases by Module
                        </h4>
                        <div style={{ height: '300px' }}>
                          {usecases.length > 0 ? (
                            <Bar 
                              data={{
                                labels: [...new Set(usecases.map(u => u.module))],
                                datasets: [{
                                  label: 'Use Cases per Module',
                                  data: [...new Set(usecases.map(u => u.module))].map(module => 
                                    usecases.filter(u => u.module === module).length
                                  ),
                                  backgroundColor: ['#4facfe', '#00f2fe', '#667eea', '#764ba2'],
                                  borderColor: ['#4facfe', '#00f2fe', '#667eea', '#764ba2'].map(color => color + 'dd'),
                                  borderWidth: 2,
                                  borderRadius: 8,
                                  borderSkipped: false,
                                }]
                              }}
                              options={{
                                ...chartOptions,
                                plugins: {
                                  ...chartOptions.plugins,
                                  title: {
                                    display: false
                                  }
                                }
                              }}
                            />
                          ) : (
                            <div style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center', 
                              height: '100%',
                              color: '#6c757d',
                              flexDirection: 'column'
                            }}>
                              <i className="fas fa-chart-bar" style={{ fontSize: '48px', marginBottom: '10px', opacity: 0.3 }}></i>
                              <p>No use cases data available</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status Distribution Chart */}
                      <div className="chart-card" style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '20px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                        border: '1px solid #e1e5e9'
                      }}>
                        <h4 style={{ 
                          textAlign: 'center', 
                          marginBottom: '15px', 
                          color: '#667eea',
                          fontSize: '16px',
                          fontWeight: '600'
                        }}>
                          Use Cases by Status
                        </h4>
                        <div style={{ height: '300px' }}>
                          {usecases.length > 0 ? (
                            <Pie 
                              data={{
                                labels: [...new Set(usecases.map(u => u.status))],
                                datasets: [{
                                  label: 'Use Cases by Status',
                                  data: [...new Set(usecases.map(u => u.status))].map(status => 
                                    usecases.filter(u => u.status === status).length
                                  ),
                                  backgroundColor: [
                                    '#28a745', '#ffc107', '#dc3545', '#6c757d', 
                                    '#17a2b8', '#6f42c1', '#fd7e14', '#20c997'
                                  ],
                                  borderColor: '#ffffff',
                                  borderWidth: 3,
                                  hoverBorderWidth: 5,
                                }]
                              }}
                              options={{
                                ...pieOptions,
                                plugins: {
                                  ...pieOptions.plugins,
                                  title: {
                                    display: false
                                  }
                                }
                              }}
                            />
                          ) : (
                            <div style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center', 
                              height: '100%',
                              color: '#6c757d',
                              flexDirection: 'column'
                            }}>
                              <i className="fas fa-chart-pie" style={{ fontSize: '48px', marginBottom: '10px', opacity: 0.3 }}></i>
                              <p>No use cases data available</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {displayMode === 'chat' && (
                  <div className="chat-container">
                    <div className="chat-message">
                      <pre>Use Case Chat functionality will be implemented here...</pre>
                    </div>
                  </div>
                )}
              </>
            )}
            
            {/* Requirement Tab Content - Only show when no other panels are active */}
            {currentView === 'requirement' && !showProfile && !showSettings && !showHelp && (
              <>
                {displayMode === 'table' && (
                  <>
                    {renderRequirementTable()}
                    <div className="requirement-actions">
                    <button 
                        className="requirement-action-btn upload"
                        onClick={handleUploadClick}
                        title="Upload one pager document"
                      >
                        <i className="fas fa-upload"></i>
                        <span>Upload One Pager</span>
                      </button>
                      
                      <button 
                        className="requirement-action-btn generate"
                        onClick={generateRequirements}
                        title="Generate new requirements"
                      >
                        <i className="fas fa-magic"></i>
                        <span>Generate Requirement</span>
                      </button>
                      
                      <button 
                        className="requirement-action-btn add-category"
                        onClick={() => {
                          showInputModal(
                            'Add New Category',
                            'Enter details for the new requirement category',
                            [
                              { key: 'categoryName', label: 'Category Name', type: 'text', placeholder: 'Enter category name...' },
                            ],
                            async (inputs) => {
                              if (inputs.categoryName) {
                                showAlert(`New requirement category "${inputs.categoryName}"`, 'success');

                                // ✅ Call your function with category name as inputText
                                await contextgenratedrequirment(inputs.categoryName);
                              }
                            }
                          );
                        }}
                        title="Add new requirement category"
                      >
                        <i className="fas fa-plus-circle"></i>
                        <span>Add New Categories</span>
                      </button>
                    </div>
                  </>
                )}
                {displayMode === 'graph' && (
                  <div className="graph-container">
                    <div className="graph-header">
                      <h3 style={{ textAlign: 'center', marginBottom: '20px', color: '#2c3e50' }}>
                        Requirements Analysis Dashboard
                      </h3>
                    </div>
                    
                    <div className="charts-grid" style={{ 
                      display: 'grid', 
                      gridTemplateColumns: '1fr 1fr', 
                      gap: '20px', 
                      height: '70vh',
                      marginBottom: '20px' 
                    }}>
                      {/* Module Distribution Chart */}
                      <div className="chart-card" style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '20px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                        border: '1px solid #e1e5e9'
                      }}>
                        <h4 style={{ 
                          textAlign: 'center', 
                          marginBottom: '15px', 
                          color: '#667eea',
                          fontSize: '16px',
                          fontWeight: '600'
                        }}>
                          Requirements by Module
                        </h4>
                        <div style={{ height: '300px' }}>
                          {requirements.length > 0 ? (
                            <Bar 
                              data={{
                                ...getRequirementChartConfigs().moduleBarConfig
                              }}
                              options={{
                                ...chartOptions,
                                plugins: {
                                  ...chartOptions.plugins,
                                  title: {
                                    display: false
                                  }
                                }
                              }}
                            />
                          ) : (
                            <div style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center', 
                              height: '100%',
                              color: '#6c757d',
                              flexDirection: 'column'
                            }}>
                              <i className="fas fa-chart-bar" style={{ fontSize: '48px', marginBottom: '10px', opacity: 0.3 }}></i>
                              <p>No requirements data available</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status Distribution Chart */}
                      <div className="chart-card" style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '20px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                        border: '1px solid #e1e5e9'
                      }}>
                        <h4 style={{ 
                          textAlign: 'center', 
                          marginBottom: '15px', 
                          color: '#667eea',
                          fontSize: '16px',
                          fontWeight: '600'
                        }}>
                          Requirements by Status
                        </h4>
                        <div style={{ height: '300px' }}>
                          {requirements.length > 0 ? (
                            <Pie 
                              data={{
                                ...getRequirementChartConfigs().statusPieConfig
                              }}
                              options={{
                                ...pieOptions,
                                plugins: {
                                  ...pieOptions.plugins,
                                  title: {
                                    display: false
                                  }
                                }
                              }}
                            />
                          ) : (
                            <div style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center', 
                              height: '100%',
                              color: '#6c757d',
                              flexDirection: 'column'
                            }}>
                              <i className="fas fa-chart-pie" style={{ fontSize: '48px', marginBottom: '10px', opacity: 0.3 }}></i>
                              <p>No requirements data available</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Category Distribution Chart - Full Width */}
                    <div className="chart-card" style={{
                      background: 'white',
                      borderRadius: '16px',
                      padding: '20px',
                      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                      border: '1px solid #e1e5e9',
                      height: '400px'
                    }}>
                      <h4 style={{ 
                        textAlign: 'center', 
                        marginBottom: '15px', 
                        color: '#667eea',
                        fontSize: '16px',
                        fontWeight: '600'
                      }}>
                        Requirements by Module & Category
                      </h4>
                      <div style={{ height: '320px' }}>
                        {requirements.length > 0 ? (
                          <Bar 
                            data={{
                              ...getRequirementChartConfigs().categoryBarConfig
                            }}
                            options={{
                              ...chartOptions,
                              plugins: {
                                ...chartOptions.plugins,
                                title: {
                                  display: false
                                }
                              }
                            }}
                          />
                        ) : (
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center', 
                            height: '100%',
                            color: '#6c757d',
                            flexDirection: 'column'
                          }}>
                            <i className="fas fa-chart-area" style={{ fontSize: '48px', marginBottom: '10px', opacity: 0.3 }}></i>
                            <p>No requirements data available</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                {displayMode === 'chat' && (
                  <div className="chat-container">
                    <div className="chat-message">
                      <pre>Requirement Chat functionality will be implemented here...</pre>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Testcase Tab Content - Only show when no other panels are active */}
            {currentView === 'testcase' && !showProfile && !showSettings && !showHelp && (
              <>
                {displayMode === 'table' && (
                  <>
                    {renderTestcaseTable()}
                  </>
                )}
                {displayMode === 'graph' && (
                  <div className="graph-container">
                    <div className="graph-header">
                      <h3 style={{ textAlign: 'center', marginBottom: '20px', color: '#2c3e50' }}>
                        Testcases Analysis Dashboard
                      </h3>
                    </div>
                    
                    <div className="charts-grid" style={{ 
                      display: 'grid', 
                      gridTemplateColumns: '1fr 1fr', 
                      gap: '20px', 
                      height: '70vh',
                      marginBottom: '20px' 
                    }}>
                      {/* Module Distribution Doughnut Chart */}
                      <div className="chart-card" style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '20px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                        border: '1px solid #e1e5e9'
                      }}>
                        <h4 style={{ 
                          textAlign: 'center', 
                          marginBottom: '15px', 
                          color: '#667eea',
                          fontSize: '16px',
                          fontWeight: '600'
                        }}>
                          Testcases by Module
                        </h4>
                        <div style={{ height: '300px' }}>
                          {testcases.length > 0 ? (
                            <Doughnut 
                              data={{
                                ...getTestcaseChartConfigs().moduleDoughnutConfig
                              }}
                              options={{
                                ...pieOptions,
                                plugins: {
                                  ...pieOptions.plugins,
                                  title: {
                                    display: false
                                  }
                                }
                              }}
                            />
                          ) : (
                            <div style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center', 
                              height: '100%',
                              color: '#6c757d',
                              flexDirection: 'column'
                            }}>
                              <i className="fas fa-chart-doughnut" style={{ fontSize: '48px', marginBottom: '10px', opacity: 0.3 }}></i>
                              <p>No testcases data available</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Module Statistics Card */}
                      <div className="chart-card" style={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        borderRadius: '16px',
                        padding: '20px',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                        border: '1px solid #e1e5e9',
                        color: 'white',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center'
                      }}>
                        <h4 style={{ 
                          textAlign: 'center', 
                          marginBottom: '20px', 
                          fontSize: '16px',
                          fontWeight: '600'
                        }}>
                          Testcase Statistics
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '5px' }}>
                              {testcases.length}
                            </div>
                            <div style={{ fontSize: '14px', opacity: 0.9 }}>Total Testcases</div>
                          </div>
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '5px' }}>
                              {modules.length}
                            </div>
                            <div style={{ fontSize: '14px', opacity: 0.9 }}>Active Modules</div>
                          </div>
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '5px' }}>
                              {[...new Set(testcases.map(t => t.group_name))].length}
                            </div>
                            <div style={{ fontSize: '14px', opacity: 0.9 }}>Categories</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Category Distribution Chart - Full Width */}
                    <div className="chart-card" style={{
                      background: 'white',
                      borderRadius: '16px',
                      padding: '20px',
                      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                      border: '1px solid #e1e5e9',
                      height: '400px'
                    }}>
                      <h4 style={{ 
                        textAlign: 'center', 
                        marginBottom: '15px', 
                        color: '#667eea',
                        fontSize: '16px',
                        fontWeight: '600'
                      }}>
                        Testcases by Module & Category
                      </h4>
                      <div style={{ height: '320px' }}>
                        {testcases.length > 0 ? (
                          <Bar 
                            data={{
                              ...getTestcaseChartConfigs().categoryBarConfig
                            }}
                            options={{
                              ...chartOptions,
                              plugins: {
                                ...chartOptions.plugins,
                                title: {
                                  display: false
                                }
                              }
                            }}
                          />
                        ) : (
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center', 
                            height: '100%',
                            color: '#6c757d',
                            flexDirection: 'column'
                          }}>
                            <i className="fas fa-chart-area" style={{ fontSize: '48px', marginBottom: '10px', opacity: 0.3 }}></i>
                            <p>No testcases data available</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                {displayMode === 'chat' && (
                  <div className="chat-container">
                    <div className="chat-message">
                      <pre>Testcase Chat functionality will be implemented here...</pre>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Show empty content when Profile or Help is active to prevent table display */}
            {(showProfile || showHelp) && (
              <div style={{ display: 'none' }}></div>
            )}
          </div>

          {/* Hidden File Inputs */}
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleFileChange}
            accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.xls,.xlsx"
          />
          <input
            type="file"
            ref={requirementFileInputRef}
            style={{ display: 'none' }}
            onChange={handleRequirementFileChange}
            accept=".xlsx"
          />
          <input
            type="file"
            ref={testcaseFileInputRef}
            style={{ display: 'none' }}
            onChange={handleTestcaseFileChange}
            accept=".xlsx,.xls"
          />
          <input
            type="file"
            ref={usecaseFileInputRef}
            style={{ display: 'none' }}
            onChange={handleUsecaseFileChange}
            accept=".xlsx,.xls"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="footer">
        <div className="footer-content">
          <p>&copy; 2024 SAMSAN All Rights Reserved</p>
          <p>Version 1.0</p>
          <p>Valid License Key (Expires in X days)</p>
        </div>
      </div>

      {/* Alert */}
      {alertMsg && (
        <div className={`alert ${alertMsg.includes('Error') ? 'error' : 'success'}`}>
          {alertMsg}
          <span className="close-btn" onClick={() => setAlertMsg('')}>&times;</span>
        </div>
      )}

      {/* Enhanced Dump Options Modal */}
      {showDumpOptionsModal && (
        <div 
          className="modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            backdropFilter: 'blur(4px)',
            animation: 'modalFadeIn 0.3s ease-out'
          }}
          onClick={(e) => {
            if (e.target.className === 'modal-overlay') {
              setShowDumpOptionsModal(false);
              setDumpType('');
            }
          }}
        >
          <div 
            className="dump-modal"
            style={{
              backgroundColor: 'white',
              borderRadius: '20px',
              padding: '0',
              minWidth: '500px',
              maxWidth: '700px',
              width: '90%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.3)',
              border: '1px solid #e1e5e9',
              animation: 'modalSlideIn 0.4s ease-out'
            }}
          >
            {/* Enhanced Modal Header */}
            <div style={{
              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
              color: 'white',
              padding: '25px 30px',
              borderRadius: '20px 20px 0 0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              position: 'relative'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{
                  background: 'rgba(255,255,255,0.2)',
                  borderRadius: '12px',
                  padding: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <i className="fas fa-download" style={{ fontSize: '24px' }}></i>
                </div>
                <div>
                  <h3 style={{ 
                    margin: 0, 
                    fontSize: '22px', 
                    fontWeight: '700',
                    textShadow: '0 2px 4px rgba(0,0,0,0.3)'
                  }}>
                    {dumpType === 'requirement' ? 'Requirement' : 'Testcase'} Export
                  </h3>
                  <p style={{
                    margin: '5px 0 0 0',
                    fontSize: '14px',
                    opacity: 0.9,
                    fontWeight: '400'
                  }}>
                    Choose your export preference
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowDumpOptionsModal(false);
                  setDumpType('');
                }}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  fontSize: '28px',
                  borderRadius: '50%',
                  width: '40px',
                  height: '40px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.3)';
                  e.target.style.transform = 'scale(1.1) rotate(90deg)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.2)';
                  e.target.style.transform = 'scale(1) rotate(0deg)';
                }}
              >
                ×
              </button>
            </div>

            {/* Enhanced Modal Body */}
            <div style={{ padding: '30px' }}>
              <div style={{
                textAlign: 'center',
                marginBottom: '30px'
              }}>
                <p style={{ 
                  margin: '0', 
                  color: '#666', 
                  fontSize: '16px', 
                  lineHeight: '1.6',
                  fontWeight: '500'
                }}>
                  Select how you'd like to export your {dumpType === 'requirement' ? 'requirements' : 'testcases'}
                </p>
              </div>

              <div className="dump-options-grid" style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '25px',
                marginTop: '20px'
              }}>
                <div 
                  className="dump-option-card"
                  onClick={() => handleDumpOptionSelect('all')}
                  style={{
                    border: '3px solid #e8f4fd',
                    borderRadius: '16px',
                    padding: '30px 20px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.4s ease',
                    backgroundColor: '#f8fcff',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.borderColor = '#4facfe';
                    e.currentTarget.style.backgroundColor = '#e8f4fd';
                    e.currentTarget.style.transform = 'translateY(-5px)';
                    e.currentTarget.style.boxShadow = '0 10px 30px rgba(79, 172, 254, 0.3)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.borderColor = '#e8f4fd';
                    e.currentTarget.style.backgroundColor = '#f8fcff';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div className="option-icon" style={{ 
                    fontSize: '3rem', 
                    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    marginBottom: '15px' 
                  }}>
                    <i className="fas fa-globe-americas"></i>
                  </div>
                  <h4 style={{ 
                    margin: '15px 0 10px 0', 
                    color: '#2c3e50', 
                    fontSize: '18px',
                    fontWeight: '600'
                  }}>
                    Export All
                  </h4>
                  <p style={{ 
                    color: '#7f8c8d', 
                    fontSize: '14px', 
                    margin: 0, 
                    lineHeight: '1.5' 
                  }}>
                    Download complete collection of all {dumpType === 'requirement' ? 'requirements' : 'testcases'} in your system
                  </p>
                  <div style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                    color: 'white',
                    borderRadius: '20px',
                    padding: '4px 12px',
                    fontSize: '10px',
                    fontWeight: '600',
                    textTransform: 'uppercase'
                  }}>
                    Complete
                  </div>
                </div>
                
                <div 
                  className="dump-option-card"
                  onClick={() => handleDumpOptionSelect('categories')}
                  style={{
                    border: '3px solid #e8f5e8',
                    borderRadius: '16px',
                    padding: '30px 20px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.4s ease',
                    backgroundColor: '#f8fff8',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.borderColor = '#28a745';
                    e.currentTarget.style.backgroundColor = '#e8f5e8';
                    e.currentTarget.style.transform = 'translateY(-5px)';
                    e.currentTarget.style.boxShadow = '0 10px 30px rgba(40, 167, 69, 0.3)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.borderColor = '#e8f5e8';
                    e.currentTarget.style.backgroundColor = '#f8fff8';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div className="option-icon" style={{ 
                    fontSize: '3rem', 
                    background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    marginBottom: '15px' 
                  }}>
                    <i className="fas fa-layer-group"></i>
                  </div>
                  <h4 style={{ 
                    margin: '15px 0 10px 0', 
                    color: '#2c3e50', 
                    fontSize: '18px',
                    fontWeight: '600'
                  }}>
                    Export by Categories
                  </h4>
                  <p style={{ 
                    color: '#7f8c8d', 
                    fontSize: '14px', 
                    margin: 0, 
                    lineHeight: '1.5' 
                  }}>
                    Choose specific categories and modules for targeted {dumpType === 'requirement' ? 'requirements' : 'testcases'} export
                  </p>
                  <div style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                    color: 'white',
                    borderRadius: '20px',
                    padding: '4px 12px',
                    fontSize: '10px',
                    fontWeight: '600',
                    textTransform: 'uppercase'
                  }}>
                    Selective
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Category Selection Modal */}
      {showCategorySelectionModal && (
        <div 
          className="modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            backdropFilter: 'blur(4px)',
            animation: 'modalFadeIn 0.3s ease-out'
          }}
          onClick={(e) => {
            if (e.target.className === 'modal-overlay') {
              setShowCategorySelectionModal(false);
              setSelectedDumpOption('');
              setDumpType('');
            }
          }}
        >
          <div 
            className="category-modal"
            style={{
              backgroundColor: 'white',
              borderRadius: '20px',
              padding: '0',
              minWidth: '600px',
              maxWidth: '800px',
              width: '90%',
              maxHeight: '85vh',
              overflowY: 'auto',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.3)',
              border: '1px solid #e1e5e9',
              animation: 'modalSlideIn 0.4s ease-out'
            }}
          >
            {/* Enhanced Modal Header */}
            <div style={{
              background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
              color: '#2c3e50',
              padding: '25px 30px',
              borderRadius: '20px 20px 0 0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              position: 'relative'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{
                  background: 'rgba(255,255,255,0.3)',
                  borderRadius: '12px',
                  padding: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <i className="fas fa-layer-group" style={{ fontSize: '24px', color: '#2c3e50' }}></i>
                </div>
                <div>
                  <h3 style={{ 
                    margin: 0, 
                    fontSize: '22px', 
                    fontWeight: '700',
                    textShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}>
                    Select {dumpType === 'requirement' ? 'Requirement' : 'Testcase'} Category
                  </h3>
                  <p style={{
                    margin: '5px 0 0 0',
                    fontSize: '14px',
                    opacity: 0.8,
                    fontWeight: '400'
                  }}>
                    Choose specific categories for export
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowCategorySelectionModal(false);
                  setSelectedDumpOption('');
                  setDumpType('');
                }}
                style={{
                  background: 'rgba(255,255,255,0.3)',
                  border: 'none',
                  color: '#2c3e50',
                  fontSize: '28px',
                  borderRadius: '50%',
                  width: '40px',
                  height: '40px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.5)';
                  e.target.style.transform = 'scale(1.1) rotate(90deg)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.3)';
                  e.target.style.transform = 'scale(1) rotate(0deg)';
                }}
              >
                ×
              </button>
            </div>

            {/* Enhanced Modal Body */}
            <div style={{ padding: '30px' }}>
              <div style={{
                textAlign: 'center',
                marginBottom: '25px'
              }}>
                <p style={{ 
                  margin: '0', 
                  color: '#666', 
                  fontSize: '16px', 
                  lineHeight: '1.6',
                  fontWeight: '500'
                }}>
                  Select a category from the modules below to export specific {dumpType === 'requirement' ? 'requirements' : 'testcases'}
                </p>
              </div>

              <div className="category-selection-grid" style={{
                maxHeight: '450px',
                overflowY: 'auto',
                border: '2px solid #f1f3f4',
                borderRadius: '16px',
                padding: '20px',
                backgroundColor: '#fafbfc'
              }}>
                {modules.map(module => {
                  const categories = getCategoriesForModule(module);
                  const itemCount = dumpType === 'requirement' 
                    ? requirements.filter(item => item.module === module)
                    : testcases.filter(item => item.module === module);
                  
                  return (
                    <div key={module} style={{ marginBottom: '25px' }}>
                      <div style={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        padding: '12px 20px',
                        borderRadius: '12px',
                        marginBottom: '15px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <h4 style={{ 
                          margin: 0,
                          fontSize: '16px',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px'
                        }}>
                          <i className="fas fa-cube"></i> {module}
                        </h4>
                        <span style={{
                          background: 'rgba(255,255,255,0.2)',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}>
                          {itemCount.length} total items
                        </span>
                      </div>
                      <div style={{ paddingLeft: '10px' }}>
                        {categories.map(category => {
                          const categoryItems = dumpType === 'requirement'
                            ? requirements.filter(item => item.module === module && item.group_name === category)
                            : testcases.filter(item => item.module === module && item.group_name === category);
                          
                          return (
                            <div 
                              key={`${module}-${category}`}
                              className="category-selection-item"
                              onClick={() => handleCategorySelect(category, module)}
                              style={{
                                padding: '15px 20px',
                                margin: '8px 0',
                                border: '2px solid #e8f0fe',
                                borderRadius: '12px',
                                cursor: 'pointer',
                                transition: 'all 0.4s ease',
                                backgroundColor: 'white',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                position: 'relative',
                                overflow: 'hidden'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = '#e8f0fe';
                                e.currentTarget.style.borderColor = '#4285f4';
                                e.currentTarget.style.transform = 'translateX(8px) scale(1.02)';
                                e.currentTarget.style.boxShadow = '0 8px 25px rgba(66, 133, 244, 0.2)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'white';
                                e.currentTarget.style.borderColor = '#e8f0fe';
                                e.currentTarget.style.transform = 'translateX(0) scale(1)';
                                e.currentTarget.style.boxShadow = 'none';
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{
                                  background: 'linear-gradient(135deg, #4285f4 0%, #34a853 100%)',
                                  color: 'white',
                                  borderRadius: '8px',
                                  padding: '8px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}>
                                  <i className="fas fa-folder" style={{ fontSize: '14px' }}></i>
                                </div>
                                <span style={{ 
                                  fontWeight: '600', 
                                  color: '#2c3e50',
                                  fontSize: '15px'
                                }}>
                                  {category}
                                </span>
                              </div>
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px'
                              }}>
                                <span style={{ 
                                  background: 'linear-gradient(135deg, #4285f4 0%, #34a853 100%)', 
                                  color: 'white', 
                                  padding: '6px 12px', 
                                  borderRadius: '20px',
                                  fontSize: '12px',
                                  fontWeight: '700'
                                }}>
                                  {categoryItems.length} items
                                </span>
                                <i className="fas fa-arrow-right" style={{ 
                                  color: '#4285f4', 
                                  fontSize: '16px',
                                  transition: 'transform 0.3s ease' 
                                }}></i>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Format Selection Modal */}
      {showDumpFormatModal && (
        <div 
          className="modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            backdropFilter: 'blur(4px)',
            animation: 'modalFadeIn 0.3s ease-out'
          }}
          onClick={(e) => {
            if (e.target.className === 'modal-overlay') {
              setShowDumpFormatModal(false);
              setSelectedDumpOption('');
              setDumpType('');
            }
          }}
        >
          <div 
            className="format-modal"
            style={{
              backgroundColor: 'white',
              borderRadius: '20px',
              padding: '0',
              minWidth: '550px',
              maxWidth: '750px',
              width: '90%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.3)',
              border: '1px solid #e1e5e9',
              animation: 'modalSlideIn 0.4s ease-out'
            }}
          >
            {/* Enhanced Modal Header */}
            <div style={{
              background: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 50%, #fecfef 100%)',
              color: '#2c3e50',
              padding: '25px 30px',
              borderRadius: '20px 20px 0 0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              position: 'relative'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{
                  background: 'rgba(255,255,255,0.3)',
                  borderRadius: '12px',
                  padding: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <i className="fas fa-file-export" style={{ fontSize: '24px', color: '#2c3e50' }}></i>
                </div>
                <div>
                  <h3 style={{ 
                    margin: 0, 
                    fontSize: '22px', 
                    fontWeight: '700',
                    textShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}>
                    Choose Download Format
                  </h3>
                  <p style={{
                    margin: '5px 0 0 0',
                    fontSize: '14px',
                    opacity: 0.8,
                    fontWeight: '400'
                  }}>
                    Select your preferred file format
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowDumpFormatModal(false);
                  setSelectedDumpOption('');
                  setDumpType('');
                }}
                style={{
                  background: 'rgba(255,255,255,0.3)',
                  border: 'none',
                  color: '#2c3e50',
                  fontSize: '28px',
                  borderRadius: '50%',
                  width: '40px',
                  height: '40px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.5)';
                  e.target.style.transform = 'scale(1.1) rotate(90deg)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.3)';
                  e.target.style.transform = 'scale(1) rotate(0deg)';
                }}
              >
                ×
              </button>
            </div>

            {/* Enhanced Modal Body */}
            <div style={{ padding: '30px' }}>
              {/* Selection Summary */}
              <div style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                padding: '20px',
                borderRadius: '16px',
                marginBottom: '30px',
                textAlign: 'center'
              }}>
                <div style={{ marginBottom: '8px' }}>
                  <i className="fas fa-info-circle" style={{ fontSize: '20px', marginRight: '10px' }}></i>
                  <span style={{ fontSize: '16px', fontWeight: '600' }}>Export Selection</span>
                </div>
                <p style={{ 
                  margin: '0', 
                  fontSize: '18px', 
                  fontWeight: '700',
                  textShadow: '0 1px 3px rgba(0,0,0,0.3)'
                }}>
                  {selectedDumpOption === 'all' 
                    ? `All ${dumpType === 'requirement' ? 'Requirements' : 'Testcases'}` 
                    : `${selectedCategory} (${selectedModule})`
                  }
                </p>
                <p style={{
                  margin: '5px 0 0 0',
                  fontSize: '14px',
                  opacity: 0.9
                }}>
                  {selectedDumpOption === 'all' ? 'Complete export' : 'Category-specific export'}
                </p>
              </div>

              <div style={{
                textAlign: 'center',
                marginBottom: '25px'
              }}>
                <p style={{ 
                  margin: '0', 
                  color: '#666', 
                  fontSize: '16px', 
                  lineHeight: '1.6',
                  fontWeight: '500'
                }}>
                  Choose your preferred file format for download
                </p>
              </div>

              <div className="format-options-grid" style={{
                display: 'grid',
                gridTemplateColumns: dumpType === 'requirement' ? '1fr 1fr' : '1fr 1fr',
                gap: '25px',
                marginTop: '20px'
              }}>
                <div 
                  className="format-option-card"
                  onClick={() => handleFinalDownload('excel')}
                  style={{
                    border: '3px solid #e8f5e8',
                    borderRadius: '16px',
                    padding: '30px 20px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.4s ease',
                    backgroundColor: '#f8fff8',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.borderColor = '#28a745';
                    e.currentTarget.style.backgroundColor = '#e8f5e8';
                    e.currentTarget.style.transform = 'translateY(-8px) scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 15px 40px rgba(40, 167, 69, 0.3)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.borderColor = '#e8f5e8';
                    e.currentTarget.style.backgroundColor = '#f8fff8';
                    e.currentTarget.style.transform = 'translateY(0) scale(1)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div className="format-icon" style={{ 
                    fontSize: '3.5rem', 
                    background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    marginBottom: '15px' 
                  }}>
                    <i className="fas fa-file-excel"></i>
                  </div>
                  <h4 style={{ 
                    margin: '15px 0 10px 0', 
                    color: '#2c3e50', 
                    fontSize: '20px',
                    fontWeight: '700'
                  }}>
                    Excel Format
                  </h4>
                  <p style={{ 
                    color: '#7f8c8d', 
                    fontSize: '14px', 
                    margin: 0, 
                    lineHeight: '1.5',
                    marginBottom: '15px'
                  }}>
                    Download as .xlsx file for spreadsheet analysis
                  </p>
                  <div style={{
                    background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                    color: 'white',
                    borderRadius: '20px',
                    padding: '8px 16px',
                    fontSize: '12px',
                    fontWeight: '600',
                    display: 'inline-block'
                  }}>
                    .XLSX
                  </div>
                  <div style={{
                    position: 'absolute',
                    top: '15px',
                    right: '15px',
                    background: 'rgba(40, 167, 69, 0.1)',
                    borderRadius: '50%',
                    padding: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <i className="fas fa-table" style={{ color: '#28a745', fontSize: '16px' }}></i>
                  </div>
                </div>
                
                {dumpType === 'requirement' ? (
                  <div 
                    className="format-option-card"
                    onClick={() => handleFinalDownload('word')}
                    style={{
                      border: '3px solid #e3f2fd',
                      borderRadius: '16px',
                      padding: '30px 20px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.4s ease',
                      backgroundColor: '#f8fcff',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.borderColor = '#2196f3';
                      e.currentTarget.style.backgroundColor = '#e3f2fd';
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.05)';
                      e.currentTarget.style.boxShadow = '0 15px 40px rgba(33, 150, 243, 0.3)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.borderColor = '#e3f2fd';
                      e.currentTarget.style.backgroundColor = '#f8fcff';
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div className="format-icon" style={{ 
                      fontSize: '3.5rem', 
                      background: 'linear-gradient(135deg, #2196f3 0%, #21cbf3 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      marginBottom: '15px' 
                    }}>
                      <i className="fas fa-file-word"></i>
                    </div>
                    <h4 style={{ 
                      margin: '15px 0 10px 0', 
                      color: '#2c3e50', 
                      fontSize: '20px',
                      fontWeight: '700'
                    }}>
                      Word Document
                    </h4>
                    <p style={{ 
                      color: '#7f8c8d', 
                      fontSize: '14px', 
                      margin: 0, 
                      lineHeight: '1.5',
                      marginBottom: '15px'
                    }}>
                      Download as .docx file for document editing
                    </p>
                    <div style={{
                      background: 'linear-gradient(135deg, #2196f3 0%, #21cbf3 100%)',
                      color: 'white',
                      borderRadius: '20px',
                      padding: '8px 16px',
                      fontSize: '12px',
                      fontWeight: '600',
                      display: 'inline-block'
                    }}>
                      .DOCX
                    </div>
                    <div style={{
                      position: 'absolute',
                      top: '15px',
                      right: '15px',
                      background: 'rgba(33, 150, 243, 0.1)',
                      borderRadius: '50%',
                      padding: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <i className="fas fa-file-alt" style={{ color: '#2196f3', fontSize: '16px' }}></i>
                    </div>
                  </div>
                ) : (
                  <div 
                    className="format-option-card"
                    onClick={() => handleFinalDownload('pdf')}
                    style={{
                      border: '3px solid #ffebee',
                      borderRadius: '16px',
                      padding: '30px 20px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.4s ease',
                      backgroundColor: '#fffafa',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.borderColor = '#f44336';
                      e.currentTarget.style.backgroundColor = '#ffebee';
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.05)';
                      e.currentTarget.style.boxShadow = '0 15px 40px rgba(244, 67, 54, 0.3)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.borderColor = '#ffebee';
                      e.currentTarget.style.backgroundColor = '#fffafa';
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div className="format-icon" style={{ 
                      fontSize: '3.5rem', 
                      background: 'linear-gradient(135deg, #f44336 0%, #e91e63 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      marginBottom: '15px' 
                    }}>
                      <i className="fas fa-file-pdf"></i>
                    </div>
                    <h4 style={{ 
                      margin: '15px 0 10px 0', 
                      color: '#2c3e50', 
                      fontSize: '20px',
                      fontWeight: '700'
                    }}>
                      PDF Document
                    </h4>
                    <p style={{ 
                      color: '#7f8c8d', 
                      fontSize: '14px', 
                      margin: 0, 
                      lineHeight: '1.5',
                      marginBottom: '15px'
                    }}>
                      Download as .pdf file for professional sharing
                    </p>
                    <div style={{
                      background: 'linear-gradient(135deg, #f44336 0%, #e91e63 100%)',
                      color: 'white',
                      borderRadius: '20px',
                      padding: '8px 16px',
                      fontSize: '12px',
                      fontWeight: '600',
                      display: 'inline-block'
                    }}>
                      .PDF
                    </div>
                    <div style={{
                      position: 'absolute',
                      top: '15px',
                      right: '15px',
                      background: 'rgba(244, 67, 54, 0.1)',
                      borderRadius: '50%',
                      padding: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <i className="fas fa-print" style={{ color: '#f44336', fontSize: '16px' }}></i>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Traceability Matrix Modal */}
      {showTraceabilityModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Traceability Matrix</h3>
              <button 
                className="close-button"
                onClick={() => setShowTraceabilityModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p>Traceability matrix has been generated successfully.</p>
              <div className="modal-actions">
                <button 
                  className="btn-like"
                  onClick={downloadTraceabilityMatrix}
                >
                  <i className="fas fa-download"></i> Download
                </button>
                <button 
                  className="btn-like"
                  onClick={() => setShowTraceabilityModal(false)}
                >
                  Cancel
                </button>
                <button 
                  className="btn-like"
                  onClick={() => {
                    // Handle upload functionality
                    showAlert('Upload functionality will be implemented', 'info');
                  }}
                >
                  <i className="fas fa-upload"></i> Upload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Requirement Dump Modal */}
      {showRequirementDumpModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Requirement Dump by Categories</h3>
              <button 
                className="close-button"
                onClick={() => setShowRequirementDumpModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p>Requirement dump has been generated successfully.</p>
              <div className="modal-actions">
                <button 
                  className="btn-like"
                  onClick={downloadRequirementDump}
                >
                  <i className="fas fa-download"></i> Download
                </button>
                <button 
                  className="btn-like"
                  onClick={() => setShowRequirementDumpModal(false)}
                >
                  Cancel
                </button>
                <button 
                  className="btn-like"
                  onClick={() => {
                    // Handle upload functionality
                    showAlert('Upload functionality will be implemented', 'info');
                  }}
                >
                  <i className="fas fa-upload"></i> Upload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Testcase Dump Modal */}
      {showTestcaseDumpModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Testcase Dump by Categories</h3>
              <button 
                className="close-button"
                onClick={() => setShowTestcaseDumpModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p>Testcase dump has been generated successfully.</p>
              <div className="modal-actions">
                <button 
                  className="btn-like"
                  onClick={downloadTestcaseDump}
                >
                  <i className="fas fa-download"></i> Download
                </button>
                <button 
                  className="btn-like"
                  onClick={() => setShowTestcaseDumpModal(false)}
                >
                  Cancel
                </button>
                <button 
                  className="btn-like"
                  onClick={() => {
                    // Handle upload functionality
                    showAlert('Upload functionality will be implemented', 'info');
                  }}
                >
                  <i className="fas fa-upload"></i> Upload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Requirement/Testcase Context Menu */}
      {contextMenu1.visible && (
        <div
          className="custom-context-menu"
          style={{ top: contextMenu1.y, left: contextMenu1.x, position: 'fixed', zIndex: 1000 }}
          onClick={() => setContextMenu1({ ...contextMenu1, visible: false })}
        >
          {contextMenu1.type === 'usecase' ? (
            <>
              <button onClick={() => {
                setContextMenu1({ ...contextMenu1, visible: false });
                showFormModal(
                  'Add New Use Case',
                  'Enter details for the new use case',
                  [
                    { key: 'usecaseId', label: 'Use Case ID', type: 'text', placeholder: 'Enter use case ID...' },
                    { key: 'usecaseName', label: 'Use Case Name', type: 'textarea', placeholder: 'Enter use case description...' },
                    { key: 'actor', label: 'Actor', type: 'text', placeholder: 'Enter actor...' },
                    { key: 'module', label: 'Module', type: 'text', placeholder: 'Enter module name...' },
                    { key: 'category', label: 'Category', type: 'text', placeholder: 'Enter category...' }
                  ],
                  (inputs) => {
                    if (inputs.usecaseId && inputs.usecaseName && inputs.actor && inputs.module && inputs.category) {
                      showAlert(`Use case ${inputs.usecaseId} will be added`, 'success');
                      // Here you would call your API to add use case
                    }
                  }
                );
              }}>
                Add Use Case
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showConfirmModal(
                  'Delete Use Case',
                  `Are you sure you want to delete use case "${contextMenu1.data.usecase_id}"? This action cannot be undone.`,
                  () => showAlert(`Use case ${contextMenu1.data.usecase_id} will be deleted`, 'success')
                );
              }}>
                Delete Use Case
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showFormModal(
                  'Edit Use Case',
                  `Update details for use case "${contextMenu1.data.usecase_id}"`,
                  [
                    { key: 'usecaseName', label: 'Use Case Name', type: 'textarea', placeholder: 'Enter use case description...' },
                    { key: 'actor', label: 'Actor', type: 'text', placeholder: 'Enter actor...' },
                    { key: 'module', label: 'Module', type: 'text', placeholder: 'Enter module name...' },
                    { key: 'category', label: 'Category', type: 'text', placeholder: 'Enter category...' }
                  ],
                  (inputs) => {
                    if (inputs.usecaseName && inputs.actor && inputs.module && inputs.category) {
                      showAlert(`Use case ${contextMenu1.data.usecase_id} will be updated`, 'success');
                      // Here you would call your API to update use case
                    }
                  },
                  null,
                  {
                    usecaseName: contextMenu1.data.usecase_name,
                    actor: contextMenu1.data.actor,
                    module: contextMenu1.data.module,
                    category: contextMenu1.data.category
                  }
                );
              }}>
                Rename/Edit
              </button>
            </>
          ) : contextMenu1.type === 'testcase' ? (
            <>
              <button onClick={() => {
                setContextMenu1({ ...contextMenu1, visible: false });
                showFormModal(
                  'Add New Test Case',
                  'Enter details for the new test case',
                  [
                    { key: 'testcaseId', label: 'Test Case ID', type: 'text', placeholder: 'Enter test case ID...' },
                    { key: 'title', label: 'Title', type: 'text', placeholder: 'Enter test case title...' },
                    { key: 'module', label: 'Module', type: 'text', placeholder: 'Enter module name...' },
                    { key: 'groupName', label: 'Group Name', type: 'text', placeholder: 'Enter group name...' },
                    { key: 'objective', label: 'Objective', type: 'textarea', placeholder: 'Enter test objective...' }
                  ],
                  (inputs) => {
                    if (inputs.testcaseId && inputs.title && inputs.module && inputs.groupName && inputs.objective) {
                      showAlert(`Test case ${inputs.testcaseId} will be added`, 'success');
                      // Here you would call your API to add test case
                    }
                  }
                );
              }}>
                Add Test Case
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showConfirmModal(
                  'Delete Test Case',
                  `Are you sure you want to delete test case "${contextMenu1.data.testcase_id}"? This action cannot be undone.`,
                  () => showAlert(`Test case ${contextMenu1.data.testcase_id} will be deleted`, 'success')
                );
              }}>
                Delete Test Case
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showFormModal(
                  'Edit Test Case',
                  `Update details for test case "${contextMenu1.data.testcase_id}"`,
                  [
                    { key: 'title', label: 'Title', type: 'text', placeholder: 'Enter test case title...' },
                    { key: 'module', label: 'Module', type: 'text', placeholder: 'Enter module name...' },
                    { key: 'groupName', label: 'Group Name', type: 'text', placeholder: 'Enter group name...' },
                    { key: 'objective', label: 'Objective', type: 'textarea', placeholder: 'Enter test objective...' }
                  ],
                  (inputs) => {
                    if (inputs.title && inputs.module && inputs.groupName && inputs.objective) {
                      showAlert(`Test case ${contextMenu1.data.testcase_id} will be updated`, 'success');
                      // Here you would call your API to update test case
                    }
                  },
                  null,
                  {
                    title: contextMenu1.data.tittel,
                    module: contextMenu1.data.module,
                    groupName: contextMenu1.data.group_name,
                    objective: contextMenu1.data.objective
                  }
                );
              }}>
                Rename/Edit
              </button>
            </>
          ) : contextMenu1.type === 'requirement' ? (
            <>
              <button onClick={() => {
                setContextMenu1({ ...contextMenu1, visible: false });
                showFormModal(
                  'Add New Requirement',
                  'Enter details for the new requirement',
                  [
                    { key: 'reqId', label: 'Requirement ID', type: 'text', placeholder: 'Enter requirement ID...' },
                    { key: 'reqText', label: 'Requirement Text', type: 'textarea', placeholder: 'Enter requirement description...' },
                    { key: 'reqGroupName', label: 'Group Name', type: 'text', placeholder: 'Enter group name...' },
                    { key: 'reqType', label: 'Requirement Type', type: 'select', options: [
                      { value: 'Functional', label: 'Functional' },
                      { value: 'Non-functional', label: 'Non-functional' }
                    ]},
                    { key: 'reqModule', label: 'Module', type: 'text', placeholder: 'Enter module name...' }
                  ],
                  (inputs) => {
                    if (inputs.reqId && inputs.reqText && inputs.reqGroupName && inputs.reqType && inputs.reqModule) {
                      addRequirement({
                        reqId: inputs.reqId,
                        reqText: inputs.reqText,
                        reqGroupName: inputs.reqGroupName,
                        reqType: inputs.reqType,
                        reqModule: inputs.reqModule
                      });
                    }
                  }
                );
              }}>
                Add Requirement
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showConfirmModal(
                  'Delete Requirement',
                  `Are you sure you want to delete requirement "${contextMenu1.data.req_id}"? This action cannot be undone.`,
                  () => deleteRequirement(contextMenu1.data.req_text, contextMenu1.data.group_name)
                );
              }}>
                Delete Requirement
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showFormModal(
                  'Edit Requirement',
                  `Update details for requirement "${contextMenu1.data.req_id}"`,
                  [
                    { key: 'inputText', label: 'Requirement Text', type: 'textarea', placeholder: 'Enter requirement description...' },
                    { key: 'groupName', label: 'Group Name', type: 'text', placeholder: 'Enter group name...' },
                    { key: 'req_type', label: 'Requirement Type', type: 'select', options: [
                      { value: 'Functional', label: 'Functional' },
                      { value: 'Non-functional', label: 'Non-functional' }
                    ]},
                    { key: 'module', label: 'Module', type: 'text', placeholder: 'Enter module name...' }
                  ],
                  (inputs) => {
                    if (inputs.inputText && inputs.groupName && inputs.req_type && inputs.module) {
                      updateRequirement({
                        inputText: inputs.inputText,
                        req_text: contextMenu1.data.req_text,
                        groupName: inputs.groupName,
                        req_type: inputs.req_type,
                        module: inputs.module
                      });
                    }
                  },
                  null,
                  {
                    inputText: contextMenu1.data.req_text,
                    groupName: contextMenu1.data.group_name,
                    req_type: contextMenu1.data.req_type,
                    module: contextMenu1.data.module
                  }
                );
              }}>
                Rename/Edit
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showInputModal(
                  'Move Requirement',
                  `Enter destination group for requirement "${contextMenu1.data.req_id}"`,
                  [
                    { key: 'targetGroup', label: 'Destination Group', type: 'text', placeholder: 'Enter destination group name...' }
                  ],
                  (inputs) => {
                    if (inputs.targetGroup && inputs.targetGroup.trim()) {
                      moveRequirement(contextMenu1.data.req_id, inputs.targetGroup.trim());
                    }
                  }
                );
              }}>
                Move
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showInputModal(
                  'Clone Requirement',
                  `Enter group name for cloned requirement "${contextMenu1.data.req_id}"`,
                  [
                    { key: 'cloneGroup', label: 'Clone Group', type: 'text', placeholder: 'Enter clone group name...' }
                  ],
                  (inputs) => {
                    if (inputs.cloneGroup && inputs.cloneGroup.trim()) {
                      cloneRequirement(contextMenu1.data.req_id, inputs.cloneGroup.trim());
                    }
                  }
                );
              }}>
                Clone
              </button>
            </>
          ) : (
            <>
              <button onClick={() => {
                setContextMenu1({ ...contextMenu1, visible: false });
                showFormModal(
                  'Add New Testcase',
                  'Enter details for the new testcase',
                  [
                    { key: 'testcase_id', label: 'Testcase ID', type: 'text', placeholder: 'Enter testcase ID...' },
                    { key: 'tittel', label: 'Title', type: 'text', placeholder: 'Enter testcase title...' },
                    { key: 'module', label: 'Module', type: 'text', placeholder: 'Enter module name...' },
                    { key: 'group_name', label: 'Group Name', type: 'text', placeholder: 'Enter group name...' },
                    { key: 'objective', label: 'Objective', type: 'textarea', placeholder: 'Enter test objective...' },
                    { key: 'precondition', label: 'Precondition', type: 'textarea', placeholder: 'Enter preconditions...' },
                    { key: 'test_step', label: 'Test Steps', type: 'textarea', placeholder: 'Enter test steps...' },
                    { key: 'expected_result', label: 'Expected Result', type: 'textarea', placeholder: 'Enter expected result...' },
                    { key: 'actual_result', label: 'Actual Result', type: 'textarea', placeholder: 'Enter actual result (optional)...' }
                  ],
                  (inputs) => {
                    if (inputs.testcase_id && inputs.tittel && inputs.module && inputs.group_name) {
                      addTestcase({
                        testcase_id: inputs.testcase_id,
                        tittel: inputs.tittel,
                        module: inputs.module,
                        group_name: inputs.group_name,
                        objective: inputs.objective || '',
                        precondition: inputs.precondition || '',
                        test_step: inputs.test_step || '',
                        expected_result: inputs.expected_result || '',
                        actual_result: inputs.actual_result || ''
                      });
                    }
                  }
                );
              }}>
                Add Testcase
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showConfirmModal(
                  'Delete Testcase',
                  `Are you sure you want to delete testcase "${contextMenu1.data.testcase_id}"? This action cannot be undone.`,
                  () => deleteTestcase(contextMenu1.data.tittel, contextMenu1.data.group_name)
                );
              }}>
                Delete Testcase
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showInputModal(
                  'Move Testcase',
                  `Enter destination group for testcase "${contextMenu1.data.testcase_id}"`,
                  [
                    { key: 'targetGroup', label: 'Destination Group', type: 'text', placeholder: 'Enter destination group name...' }
                  ],
                  (inputs) => {
                    if (inputs.targetGroup && inputs.targetGroup.trim()) {
                      moveTestcase(contextMenu1.data.testcase_id, contextMenu1.data.tittel, inputs.targetGroup.trim());
                    }
                  }
                );
              }}>
                Move Testcase
              </button>
              <button onClick={() => { 
                setContextMenu1({ ...contextMenu1, visible: false });
                showInputModal(
                  'Clone Testcase',
                  `Enter group name for cloned testcase "${contextMenu1.data.testcase_id}"`,
                  [
                    { key: 'cloneGroup', label: 'Clone Group', type: 'text', placeholder: 'Enter clone group name...' }
                  ],
                  (inputs) => {
                    if (inputs.cloneGroup && inputs.cloneGroup.trim()) {
                      cloneTestcase(contextMenu1.data.testcase_id, contextMenu1.data.tittel, inputs.cloneGroup.trim());
                    }
                  }
                );
              }}>
                Clone Testcase
              </button>
            </>
          )}
        </div>
      )}

      {/* Context Menu */}
      {contextMenu.visible && (
        <div
          className="custom-context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x, position: 'fixed', zIndex: 1000 }}
          onClick={() => setContextMenu({ ...contextMenu, visible: false })}
        >
          {contextMenu.type === 'requirement-category' ? (
            <>
              <button onClick={() => {
                setContextMenu({ ...contextMenu, visible: false });
                if (requirementFileInputRef.current) requirementFileInputRef.current.click();
              }}>
                Upload Requirement
              </button>
              <button onClick={() => { 
                setContextMenu({ ...contextMenu, visible: false });
                showConfirmModal(
                  'Delete Categories',
                  `Are you sure you want to delete "${contextMenu.category}" from "${contextMenu.module}"? This action cannot be undone.`,
                  () => deleteRequirementCategories(contextMenu.category, contextMenu.module)
                );
              }}>
                Delete Categories
              </button>
              <button onClick={() => { 
                setContextMenu({ ...contextMenu, visible: false });
                showInputModal(
                  'Rename Category',
                  `Enter new name for category "${contextMenu.category}"`,
                  [
                    { key: 'newName', label: 'New Category Name', type: 'text', placeholder: 'Enter new category name...', defaultValue: contextMenu.category }
                  ],
                  (inputs) => {
                    if (inputs.newName && inputs.newName.trim()) {
                      renameCategories(contextMenu.module, contextMenu.category, inputs.newName.trim());
                    }
                  }
                );
              }}>
                Rename
              </button>
              <button onClick={() => { 
                setContextMenu({ ...contextMenu, visible: false });
                showInputModal(
                  'Clone Category',
                  `Enter name for cloned category from "${contextMenu.category}"`,
                  [
                    { key: 'cloneName', label: 'Clone Name', type: 'text', placeholder: 'Enter clone name...' }
                  ],
                  (inputs) => {
                    if (inputs.cloneName && inputs.cloneName.trim()) {
                      cloneCategories(contextMenu.module, contextMenu.category, inputs.cloneName.trim());
                    }
                  }
                );
              }}>
                Clone
              </button>
              <button onClick={() => { 
                setContextMenu({ ...contextMenu, visible: false });
                showInputModal(
                  'Move Category',
                  `Enter destination group name for "${contextMenu.category}"`,
                  [
                    { key: 'targetGroup', label: 'Destination Group', type: 'text', placeholder: 'Enter destination group name...' }
                  ],
                  (inputs) => {
                    if (inputs.targetGroup && inputs.targetGroup.trim()) {
                      moveCategories(contextMenu.category, contextMenu.module, inputs.targetGroup.trim());
                    }
                  }
                );
              }}>
                Move
              </button>
            </>
          ) : (
            <>
              <button onClick={() => {
                setContextMenu({ ...contextMenu, visible: false });
                if (testcaseFileInputRef.current) {
                  testcaseFileInputRef.current.value = null; // reset file input
                  testcaseFileInputRef.current.click();
                }
              }}>
                Upload Testcase
              </button>
              <button onClick={() => { 
                setContextMenu({ ...contextMenu, visible: false });
                showConfirmModal(
                  'Delete Categories',
                  `Are you sure you want to delete "${contextMenu.category}" from "${contextMenu.module}"? This action cannot be undone.`,
                  () => deleteTestcaseCategories(contextMenu.category, contextMenu.module)
                );
              }}>
                Delete Categories
              </button>
              <button onClick={() => { 
                setContextMenu({ ...contextMenu, visible: false });
                showInputModal(
                  'Clone Testcase Category',
                  `Enter name for cloned category from "${contextMenu.category}"`,
                  [
                    { key: 'cloneName', label: 'Clone Name', type: 'text', placeholder: 'Enter clone name...' }
                  ],
                  (inputs) => {
                    if (inputs.cloneName && inputs.cloneName.trim()) {
                      cloneCategoriesTestcase(contextMenu.module, contextMenu.category, inputs.cloneName.trim());
                    }
                  }
                );
              }}>
                Clone
              </button>
            </>
          )}
        </div>
      )}

      {/* Status Context Menu */}
      {statusContextMenu.visible && (
        <div 
          className="context-menu"
          style={{ 
            top: statusContextMenu.y, 
            left: statusContextMenu.x, 
            position: 'fixed', 
            zIndex: 1000,
            background: 'white',
            border: '1px solid #ddd',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            padding: '8px 0',
            minWidth: '180px'
          }}
          onClick={() => setStatusContextMenu({ ...statusContextMenu, visible: false })}
        >
          <div style={{ 
            padding: '8px 16px', 
            fontSize: '12px', 
            color: '#666', 
            borderBottom: '1px solid #eee',
            fontWeight: '600'
          }}>
            Change Status for: {statusContextMenu.data?.req_id}
          </div>
          
          <button 
            style={{
              width: '100%',
              padding: '10px 16px',
              border: 'none',
              background: statusContextMenu.data?.current_status === 'Approved' ? '#e8f5e8' : 'transparent',
              color: '#000000',
              textAlign: 'left',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
            onMouseEnter={(e) => e.target.style.background = '#f8f9fa'}
            onMouseLeave={(e) => e.target.style.background = statusContextMenu.data?.current_status === 'Approved' ? '#e8f5e8' : 'transparent'}
            onClick={(e) => {
              e.stopPropagation();
              updateStatusRequirement(
                statusContextMenu.data.req_text, 
                'Approved', 
                statusContextMenu.data.req_id
              );
              setStatusContextMenu({ ...statusContextMenu, visible: false });
            }}
          >
            <span style={{ 
              width: '8px', 
              height: '8px', 
              borderRadius: '50%', 
              background: '#28a745',
              display: 'inline-block'
            }}></span>
            Approved
            {statusContextMenu.data?.current_status === 'Approved' && <span style={{ marginLeft: 'auto', color: '#28a745', fontWeight: 'bold' }}>✓</span>}
          </button>

          <button 
            style={{
              width: '100%',
              padding: '10px 16px',
              border: 'none',
              background: statusContextMenu.data?.current_status === 'Reject' ? '#f8e8e8' : 'transparent',
              color: '#000000',
              textAlign: 'left',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
            onMouseEnter={(e) => e.target.style.background = '#f8f9fa'}
            onMouseLeave={(e) => e.target.style.background = statusContextMenu.data?.current_status === 'Reject' ? '#f8e8e8' : 'transparent'}
            onClick={(e) => {
              e.stopPropagation();
              updateStatusRequirement(
                statusContextMenu.data.req_text, 
                'Reject', 
                statusContextMenu.data.req_id
              );
              setStatusContextMenu({ ...statusContextMenu, visible: false });
            }}
          >
            <span style={{ 
              width: '8px', 
              height: '8px', 
              borderRadius: '50%', 
              background: '#dc3545',
              display: 'inline-block'
            }}></span>
            Reject
            {statusContextMenu.data?.current_status === 'Reject' && <span style={{ marginLeft: 'auto', color: '#dc3545', fontWeight: 'bold' }}>✓</span>}
          </button>

          <button 
            style={{
              width: '100%',
              padding: '10px 16px',
              border: 'none',
              background: statusContextMenu.data?.current_status === 'Draft' ? '#fff3cd' : 'transparent',
              color: '#000000',
              textAlign: 'left',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
            onMouseEnter={(e) => e.target.style.background = '#f1f8ff'}
            onMouseLeave={(e) => e.target.style.background = statusContextMenu.data?.current_status === 'Draft' ? '#e8f4fd' : 'transparent'}
            onClick={(e) => {
              e.stopPropagation();
              updateStatusRequirement(
                statusContextMenu.data.req_text, 
                'Draft', 
                statusContextMenu.data.req_id
              );
              setStatusContextMenu({ ...statusContextMenu, visible: false });
            }}
          >
            <span style={{ 
              width: '8px', 
              height: '8px', 
              borderRadius: '50%', 
              background: '#667eea',
              display: 'inline-block'
            }}></span>
            Draft
            {statusContextMenu.data?.current_status === 'Draft' && <span style={{ marginLeft: 'auto', color: '#667eea', fontWeight: 'bold' }}>✓</span>}
          </button>

          <button 
            style={{
              width: '100%',
              padding: '10px 16px',
              border: 'none',
              background: statusContextMenu.data?.current_status === 'In Progress' ? '#d1ecf1' : 'transparent',
              color: '#000000',
              textAlign: 'left',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
            onMouseEnter={(e) => e.target.style.background = '#f1f8ff'}
            onMouseLeave={(e) => e.target.style.background = statusContextMenu.data?.current_status === 'In Progress' ? '#d1ecf1' : 'transparent'}
            onClick={(e) => {
              e.stopPropagation();
              updateStatusRequirement(
                statusContextMenu.data.req_text, 
                'In Progress', 
                statusContextMenu.data.req_id
              );
              setStatusContextMenu({ ...statusContextMenu, visible: false });
            }}
          >
            <span style={{ 
              width: '8px', 
              height: '8px', 
              borderRadius: '50%', 
              background: '#17a2b8',
              display: 'inline-block'
            }}></span>
            In Progress
            {statusContextMenu.data?.current_status === 'In Progress' && <span style={{ marginLeft: 'auto', color: '#17a2b8', fontWeight: 'bold' }}>✓</span>}
          </button>
        </div>
      )}

      {/* Project Name Modal */}
      {showProjectNameModal && (
        <div 
          className="modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            backdropFilter: 'blur(4px)'
          }}
          onClick={(e) => {
            if (e.target.className === 'modal-overlay') {
              setShowProjectNameModal(false);
            }
          }}
        >
          <div 
            className="project-modal"
            style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              padding: '0',
              minWidth: '400px',
              maxWidth: '500px',
              width: '90%',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              border: '1px solid #e1e5e9',
              animation: 'modalSlideIn 0.3s ease-out'
            }}
          >
            {/* Modal Header */}
            <div style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '20px 24px',
              borderRadius: '16px 16px 0 0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h3 style={{ 
                margin: 0, 
                fontSize: '20px', 
                fontWeight: '600',
                textShadow: '0 1px 3px rgba(0,0,0,0.3)'
              }}>
                Select Project Name
              </h3>
              <button 
                onClick={() => setShowProjectNameModal(false)}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  fontSize: '24px',
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.3)';
                  e.target.style.transform = 'scale(1.1)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.2)';
                  e.target.style.transform = 'scale(1)';
                }}
              >
                ×
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px' }}>
              <p style={{ 
                margin: '0 0 20px 0', 
                color: '#555', 
                fontSize: '16px', 
                lineHeight: '1.5' 
              }}>
                Select an existing project or create a new one:
              </p>
              
              <div style={{ marginBottom: '24px' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '8px', 
                  fontWeight: '500', 
                  color: '#333',
                  fontSize: '14px'
                }}>
                  Select Existing Project
                </label>
                <select
                  value={projectName || ''}
                  onChange={(e) => setProjectName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: '2px solid #e1e5e9',
                    borderRadius: '8px',
                    fontSize: '14px',
                    marginBottom: '16px',
                    backgroundColor: '#f8f9fa'
                  }}
                >
                  <option value="">-- Select a project --</option>
                  {availableProjects.map((project, index) => (
                    <option key={index} value={project}>
                      {project}
                    </option>
                  ))}
                </select>
                
                <div style={{ textAlign: 'center', margin: '16px 0' }}>
                  <span style={{ color: '#6c757d', fontSize: '14px' }}>OR</span>
                </div>
                
                <label style={{ 
                  display: 'block', 
                  marginBottom: '8px', 
                  fontWeight: '500', 
                  color: '#333',
                  fontSize: '14px'
                }}>
                  Create New Project
                </label>
                <input
                  type="text"
                  placeholder="Enter new project name..."
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: '2px solid #e1e5e9',
                    borderRadius: '8px',
                    fontSize: '14px',
                    transition: 'border-color 0.2s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#667eea';
                    e.target.style.outline = 'none';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e1e5e9';
                  }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleProjectNameSubmit();
                    }
                  }}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              padding: '20px 24px',
              borderTop: '1px solid #e1e5e9',
              backgroundColor: '#f8f9fa',
              borderRadius: '0 0 16px 16px'
            }}>
              <button
                onClick={() => setShowProjectNameModal(false)}
                style={{
                  padding: '10px 20px',
                  border: '2px solid #6c757d',
                  backgroundColor: 'transparent',
                  color: '#6c757d',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.backgroundColor = '#6c757d';
                  e.target.style.color = 'white';
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                  e.target.style.color = '#6c757d';
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleProjectNameSubmit}
                style={{
                  padding: '10px 24px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                  color: 'white',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-1px)';
                  e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
                }}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Action Modal */}
      {showActionModal && (
        <div 
          className="modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            backdropFilter: 'blur(4px)'
          }}
          onClick={(e) => {
            if (e.target.className === 'modal-overlay') {
              handleModalCancel();
            }
          }}
        >
          <div 
            className="action-modal"
            style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              padding: '0',
              minWidth: '400px',
              maxWidth: '600px',
              width: '90%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              border: '1px solid #e1e5e9',
              animation: 'modalSlideIn 0.3s ease-out'
            }}
          >
            {/* Modal Header */}
            <div style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '20px 24px',
              borderRadius: '16px 16px 0 0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h3 style={{ 
                margin: 0, 
                fontSize: '20px', 
                fontWeight: '600',
                textShadow: '0 1px 3px rgba(0,0,0,0.3)'
              }}>
                {actionModalConfig.title}
              </h3>
              <button 
                onClick={handleModalCancel}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  fontSize: '24px',
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.3)';
                  e.target.style.transform = 'scale(1.1)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'rgba(255,255,255,0.2)';
                  e.target.style.transform = 'scale(1)';
                }}
              >
                ×
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px' }}>
              {actionModalConfig.message && (
                <p style={{ 
                  margin: '0 0 20px 0', 
                  color: '#555', 
                  fontSize: '16px', 
                  lineHeight: '1.5' 
                }}>
                  {actionModalConfig.message}
                </p>
              )}

              {/* Input Fields */}
              {actionModalConfig.inputs.length > 0 && (
                <div style={{ marginBottom: '24px' }}>
                  {actionModalConfig.inputs.map((input, index) => (
                    <div key={input.key} style={{ marginBottom: '16px' }}>
                      <label style={{ 
                        display: 'block', 
                        marginBottom: '8px', 
                        fontWeight: '500', 
                        color: '#333',
                        fontSize: '14px'
                      }}>
                        {input.label}
                      </label>
                      {input.type === 'textarea' ? (
                        <textarea
                          placeholder={input.placeholder || ''}
                          value={modalInputs[input.key] || input.defaultValue || ''}
                          onChange={(e) => handleModalInputChange(input.key, e.target.value)}
                          style={{
                            width: '100%',
                            padding: '12px 16px',
                            border: '2px solid #e1e5e9',
                            borderRadius: '8px',
                            fontSize: '14px',
                            transition: 'border-color 0.2s ease',
                            resize: 'vertical',
                            minHeight: '80px',
                            fontFamily: 'inherit'
                          }}
                          onFocus={(e) => {
                            e.target.style.borderColor = '#667eea';
                            e.target.style.outline = 'none';
                          }}
                          onBlur={(e) => {
                            e.target.style.borderColor = '#e1e5e9';
                          }}
                        />
                      ) : input.type === 'select' ? (
                        <select
                          value={modalInputs[input.key] || input.defaultValue || ''}
                          onChange={(e) => handleModalInputChange(input.key, e.target.value)}
                          style={{
                            width: '100%',
                            padding: '12px 16px',
                            border: '2px solid #e1e5e9',
                            borderRadius: '8px',
                            fontSize: '14px',
                            transition: 'border-color 0.2s ease',
                            backgroundColor: 'white'
                          }}
                          onFocus={(e) => {
                            e.target.style.borderColor = '#667eea';
                            e.target.style.outline = 'none';
                          }}
                          onBlur={(e) => {
                            e.target.style.borderColor = '#e1e5e9';
                          }}
                        >
                          <option value="">Select...</option>
                          {input.options?.map(option => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={input.type || 'text'}
                          placeholder={input.placeholder || ''}
                          value={modalInputs[input.key] || input.defaultValue || ''}
                          onChange={(e) => handleModalInputChange(input.key, e.target.value)}
                          style={{
                            width: '100%',
                            padding: '12px 16px',
                            border: '2px solid #e1e5e9',
                            borderRadius: '8px',
                            fontSize: '14px',
                            transition: 'border-color 0.2s ease'
                          }}
                          onFocus={(e) => {
                            e.target.style.borderColor = '#667eea';
                            e.target.style.outline = 'none';
                          }}
                          onBlur={(e) => {
                            e.target.style.borderColor = '#e1e5e9';
                          }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              padding: '20px 24px',
              borderTop: '1px solid #e1e5e9',
              backgroundColor: '#f8f9fa',
              borderRadius: '0 0 16px 16px'
            }}>
              <button
                onClick={handleModalCancel}
                style={{
                  padding: '10px 20px',
                  border: '2px solid #6c757d',
                  backgroundColor: 'transparent',
                  color: '#6c757d',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.backgroundColor = '#6c757d';
                  e.target.style.color = 'white';
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                  e.target.style.color = '#6c757d';
                }}
              >
                {actionModalConfig.cancelText}
              </button>
              <button
                onClick={handleModalConfirm}
                style={{
                  padding: '10px 24px',
                  border: 'none',
                  background: actionModalConfig.type === 'confirm' && actionModalConfig.confirmText === 'Delete' 
                    ? 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)'
                    : 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                  color: 'white',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-1px)';
                  e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
                }}
              >
                {actionModalConfig.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SystemEng;