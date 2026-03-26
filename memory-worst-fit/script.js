document.addEventListener('DOMContentLoaded', () => {
    let blocks = [];
    let failedProcesses = [];
    
    const partitionTypeSelect = document.getElementById('partitionType');
    const memoryBlocksInput = document.getElementById('memoryBlocks');
    const processIdInput = document.getElementById('processId');
    const processSizeInput = document.getElementById('processSize');
    const allocateBtn = document.getElementById('allocateBtn');
    const nextBtn = document.getElementById('nextBtn');
    const resetBtn = document.getElementById('resetBtn');
    
    const messageDiv = document.getElementById('message');
    const memoryContainer = document.getElementById('memoryContainer');
    const internalFragSpan = document.getElementById('internalFrag');
    const externalFragSpan = document.getElementById('externalFrag');
    
    // Initialize system
    function initSystem() {
        const sizesStr = memoryBlocksInput.value;
        const sizes = sizesStr.split(',').map(s => parseInt(s.trim())).filter(s => !isNaN(s) && s > 0);
        
        if (sizes.length < 4) {
            showMessage('Please enter at least 4 valid memory block sizes.', 'error');
            return false;
        }
        
        blocks = sizes.map((size, index) => ({
            id: index + 1,
            size: size,
            allocations: []
        }));
        
        failedProcesses = [];
        updateUI();
        return true;
    }
    
    function showMessage(msg, type) {
        messageDiv.textContent = msg;
        messageDiv.className = `message ${type}`;
        messageDiv.classList.remove('hidden');
        
        setTimeout(() => {
            messageDiv.classList.add('hidden');
        }, 3000);
    }
    
    function allocateMemory() {
        if (blocks.length === 0) {
            if (!initSystem()) return;
        }
        
        const partitionType = partitionTypeSelect.value;
        const pId = processIdInput.value.trim();
        const pSize = parseInt(processSizeInput.value.trim());
        
        if (!pId) {
            showMessage('Please enter a Process ID.', 'error');
            return;
        }
        
        if (isNaN(pSize) || pSize <= 0) {
            showMessage('Please enter a valid Process Size.', 'error');
            return;
        }
        
        // Worst Fit Allocation Logic
        let selectedBlock = null;
        let maxFreeSpace = -1;
        
        for (let block of blocks) {
            let freeSpace = 0;
            
            if (partitionType === 'fixed') {
                // In Fixed Partitioning, a block can have at most 1 process
                if (block.allocations.length === 0) {
                    freeSpace = block.size;
                }
            } else {
                // In Variable Partitioning, block can be subdivided
                const usedSpace = block.allocations.reduce((sum, a) => sum + a.size, 0);
                freeSpace = block.size - usedSpace;
            }
            
            if (freeSpace >= pSize && freeSpace > maxFreeSpace) {
                maxFreeSpace = freeSpace;
                selectedBlock = block;
            }
        }
        
        if (selectedBlock) {
            selectedBlock.allocations.push({
                id: pId,
                size: pSize
            });
            showMessage(`Process ${pId} allocated successfully!`, 'success');
        } else {
            failedProcesses.push({ id: pId, size: pSize });
            showMessage(`Allocation failed: insufficient memory for ${pId}`, 'error');
        }
        
        updateUI();
    }
    
    function updateUI() {
        memoryContainer.innerHTML = '';
        
        blocks.forEach(block => {
            const blockDiv = document.createElement('div');
            blockDiv.className = 'memory-block';
            
            const totalSize = block.size;
            const usedSize = block.allocations.reduce((sum, a) => sum + a.size, 0);
            const freeSize = totalSize - usedSize;
            
            let innerHtml = '';
            
            // Draw allocations
            block.allocations.forEach(alloc => {
                const pct = (alloc.size / totalSize) * 100;
                innerHtml += `<div class="allocated-portion" style="width: ${pct}%;">
                    ${alloc.id} (${alloc.size})
                </div>`;
            });
            
            // Draw free space
            if (freeSize > 0) {
                const pct = (freeSize / totalSize) * 100;
                const partitionType = partitionTypeSelect.value;
                
                let freeLabel = `Free (${freeSize})`;
                if (partitionType === 'fixed' && block.allocations.length > 0) {
                    freeLabel = `Int. Frag (${freeSize})`;
                }
                
                innerHtml += `<div class="free-portion" style="width: ${pct}%;">
                    ${freeLabel}
                </div>`;
            }
            
            blockDiv.innerHTML = innerHtml + `<div class="block-label">Block ${block.id} capacity: ${totalSize}</div>`;
            memoryContainer.appendChild(blockDiv);
        });
        
        // Calculate Fragmentations
        const partitionType = partitionTypeSelect.value;
        let internalFrag = 0;
        let externalFrag = 0;
        
        if (partitionType === 'fixed') {
            blocks.forEach(block => {
                if (block.allocations.length > 0) {
                    const used = block.allocations[0].size;
                    internalFrag += (block.size - used);
                }
            });
        } else {
            const totalFreeSpace = blocks.reduce((sum, b) => {
                const used = b.allocations.reduce((s, a) => s + a.size, 0);
                return sum + (b.size - used);
            }, 0);
            
            if (failedProcesses.some(p => p.size <= totalFreeSpace)) {
                externalFrag = totalFreeSpace;
            }
        }
        
        internalFragSpan.textContent = internalFrag;
        externalFragSpan.textContent = externalFrag;
    }
    
    // Events
    allocateBtn.addEventListener('click', allocateMemory);
    
    nextBtn.addEventListener('click', () => {
        processIdInput.value = '';
        processSizeInput.value = '';
        processIdInput.focus();
    });
    
    resetBtn.addEventListener('click', () => {
        blocks = [];
        failedProcesses = [];
        processIdInput.value = '';
        processSizeInput.value = '';
        memoryBlocksInput.value = '100, 500, 200, 300, 600';
        messageDiv.classList.add('hidden');
        memoryContainer.innerHTML = '';
        internalFragSpan.textContent = '0';
        externalFragSpan.textContent = '0';
    });
    
    partitionTypeSelect.addEventListener('change', () => {
        if (blocks.length > 0) {
            blocks = [];
            failedProcesses = [];
            messageDiv.classList.add('hidden');
            memoryContainer.innerHTML = '';
            internalFragSpan.textContent = '0';
            externalFragSpan.textContent = '0';
            showMessage('Partition mode changed. Memory has been reset.', 'success');
        }
    });

    // Render initially empty state
    updateUI();
});
