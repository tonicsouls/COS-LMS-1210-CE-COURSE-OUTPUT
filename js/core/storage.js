/**
 * STORAGE.JS
 * Persistence layer for Course data
 * LocalStorage + Export/Import
 */

const Storage = {
    STORAGE_KEY: 'lms_agile_course_v3',

    // Save course to LocalStorage
    save(course) {
        try {
            const data = JSON.stringify(course.toJSON());
            localStorage.setItem(this.STORAGE_KEY, data);
            console.log('💾 Course saved to LocalStorage');
            return true;
        } catch (e) {
            console.error('Save failed:', e);
            return false;
        }
    },

    // Load course from LocalStorage
    load() {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY);
            if (data) {
                const parsed = JSON.parse(data);
                console.log('📂 Course loaded from LocalStorage');
                return Course.fromJSON(parsed);
            }
            return null;
        } catch (e) {
            console.error('Load failed:', e);
            return null;
        }
    },

    // Check if saved data exists
    hasSavedData() {
        return !!localStorage.getItem(this.STORAGE_KEY);
    },

    // Clear saved data
    clear() {
        localStorage.removeItem(this.STORAGE_KEY);
        console.log('🗑️ Saved data cleared');
    },

    // Export course to downloadable JSON
    exportToFile(course, filename = 'course_export.json') {
        try {
            const data = JSON.stringify(course.toJSON(), null, 2);
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            console.log('📤 Course exported to', filename);
            return true;
        } catch (e) {
            console.error('Export failed:', e);
            return false;
        }
    },

    // Import course from file
    async importFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    const course = Course.fromJSON(data);
                    console.log('📥 Course imported from file');
                    resolve(course);
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = reject;
            reader.readAsText(file);
        });
    },

    // Auto-save debounced
    _autoSaveTimeout: null,
    autoSave(course, delay = 2000) {
        if (this._autoSaveTimeout) {
            clearTimeout(this._autoSaveTimeout);
        }
        this._autoSaveTimeout = setTimeout(() => {
            this.save(course);
        }, delay);
    }
};
